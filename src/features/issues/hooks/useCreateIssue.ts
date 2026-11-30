import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchWithAuth } from '@/lib/api';
import { validateImageCount, validateImageFileResult } from '@/lib/upload-validation';
import { invalidateStudentIssueCaches } from '@/features/issues/utils/cache-invalidation';
import { parseLocationHierarchy } from '@/features/issues/utils/field-route';
import {
  parseQrScanParams,
  type CampusAssetPreset,
  type QrScanContext,
} from '@/features/issues/utils/qr-location';
import {
  buildQuickSymptomDraft,
  type QuickSymptomPreset,
} from '@/features/issues/utils/quick-report-presets';
import type { DiagnosticSummary } from '@/features/issues/utils/canned-updates';

export interface LocationHistoryItem {
  id: string;
  title: string;
  category: string;
  status: string;
  priority: string;
  location: string;
  supportVotesCount: number;
  affectedStudentsCount: number;
  afterImageUrl?: string | null;
  createdAt: string;
  updatedAt: string;
  assignedDepartment?: { name: string } | null;
  hasUpvoted?: boolean;
  diagnosticSummary?: DiagnosticSummary;
}

export interface LocationHistoryResponse {
  openIssues: LocationHistoryItem[];
  recentResolved: LocationHistoryItem[];
  totalResolvedAtLocation: number;
}

export interface UploadedFile {
  file: File;
  previewUrl: string;
  type: 'image' | 'video';
}

export type DuplicateCandidate = {
  id: string;
  title: string;
  status: string;
  location: string;
  supportVotesCount?: number;
  affectedStudentsCount?: number;
  hasUpvoted?: boolean;
  duplicateScore: number;
  duplicateReasons?: string[];
  distanceMeters?: number | null;
};

export function useCreateIssue() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const urlQrContext = useMemo(() => parseQrScanParams(searchParams), [searchParams]);
  const urlQuickParam = searchParams.get('quick') === '1';
  const appliedQrRef = useRef(false);

  const [step, setStep] = useState(1);
  const [quickMode, setQuickMode] = useState(() => Boolean(urlQrContext || urlQuickParam));
  const [qrContext, setQrContext] = useState<QrScanContext | null>(() => urlQrContext);
  const [selectedSymptomId, setSelectedSymptomId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('DORMITORY');
  const [priority, setPriority] = useState('MEDIUM');
  const [location, setLocation] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [selectedFiles, setSelectedFiles] = useState<UploadedFile[]>([]);
  const [duplicateCandidates, setDuplicateCandidates] = useState<DuplicateCandidate[]>([]);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [isCheckingDuplicates, setIsCheckingDuplicates] = useState(false);
  const [supportingDuplicateId, setSupportingDuplicateId] = useState<string | null>(null);
  const [markAffectedOnSupport, setMarkAffectedOnSupport] = useState(true);
  const [pendingDuplicateReview, setPendingDuplicateReview] = useState(false);

  const duplicateCheckSeqRef = useRef(0);
  const checkedDuplicateKeyRef = useRef<string | null>(null);
  const duplicateCheckKey = useMemo(
    () =>
      JSON.stringify([
        title.trim(),
        description.trim(),
        category,
        location.trim(),
        latitude.trim(),
        longitude.trim(),
      ]),
    [title, description, category, location, latitude, longitude]
  );

  const applyQrContext = (nextContext: QrScanContext, enableQuickMode = true) => {
    setError('');
    setPendingDuplicateReview(false);
    setQrContext(nextContext);
    setCategory(nextContext.category);
    setLocation(nextContext.location);
    setLatitude(nextContext.latitude || '');
    setLongitude(nextContext.longitude || '');
    if (nextContext.suggestedTitle && !selectedSymptomId) {
      setTitle(nextContext.suggestedTitle);
    }
    if (enableQuickMode) {
      setQuickMode(true);
    }
  };

  useEffect(() => {
    if (!urlQrContext || appliedQrRef.current) return;
    appliedQrRef.current = true;
    setQrContext(urlQrContext);
    setQuickMode(true);
    setCategory(urlQrContext.category);
    setLocation(urlQrContext.location);
    if (urlQrContext.latitude) setLatitude(urlQrContext.latitude);
    if (urlQrContext.longitude) setLongitude(urlQrContext.longitude);
    if (urlQrContext.suggestedTitle) setTitle(urlQrContext.suggestedTitle);

    // If navigated with only ?assetId=... (for custom admin-created stickers),
    // hydrate full building/room/category/GPS details from `/api/assets`.
    if (urlQrContext.assetId && !urlQrContext.building && typeof fetch === 'function') {
      fetch('/api/assets', { credentials: 'include' })
        .then((res) => (res.ok ? res.json() : null))
        .then((payload: { assets?: CampusAssetPreset[] } | null) => {
          if (!payload?.assets?.length) return;
          const resolved = parseQrScanParams(searchParams, payload.assets);
          if (resolved && resolved.building) {
            setQrContext(resolved);
            setCategory(resolved.category);
            setLocation(resolved.location);
            if (resolved.latitude) setLatitude(resolved.latitude);
            if (resolved.longitude) setLongitude(resolved.longitude);
            if (resolved.suggestedTitle) setTitle(resolved.suggestedTitle);
          }
        })
        .catch(() => {
          // Retain URL params fallback
        });
    }
  }, [urlQrContext, searchParams]);

  const applyQuickSymptom = (symptom: QuickSymptomPreset) => {
    setError('');
    setPendingDuplicateReview(false);
    setSelectedSymptomId(symptom.id);
    const draft = buildQuickSymptomDraft(symptom, qrContext);
    setTitle(draft.title);
    setDescription(draft.description);
    setPriority(draft.priority);
  };

  const { data: locationHistory, isLoading: locationHistoryLoading } =
    useQuery<LocationHistoryResponse>({
      queryKey: [
        'qr-location-history',
        qrContext?.location ?? '',
        qrContext?.assetId ?? '',
        qrContext?.category ?? '',
      ],
      queryFn: async () => {
        if (!qrContext) {
          return { openIssues: [], recentResolved: [], totalResolvedAtLocation: 0 };
        }
        const params = new URLSearchParams();
        if (qrContext.location) params.set('location', qrContext.location);
        if (qrContext.building) params.set('building', qrContext.building);
        if (qrContext.room) params.set('room', qrContext.room);
        if (qrContext.assetId) params.set('assetId', qrContext.assetId);
        if (qrContext.category) params.set('category', qrContext.category);
        if (qrContext.latitude) params.set('lat', qrContext.latitude);
        if (qrContext.longitude) params.set('lng', qrContext.longitude);

        const res = await fetchWithAuth(`/api/issues/location-history?${params.toString()}`);
        if (!res.ok) {
          return { openIssues: [], recentResolved: [], totalResolvedAtLocation: 0 };
        }
        return res.json();
      },
      enabled: Boolean(qrContext?.isPreFilled),
    });

  const createMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      const response = await fetchWithAuth('/api/issues', {
        method: 'POST',
        body: formData,
      });
      if (!response.ok) {
        if (response.status === 401) router.push('/login');
        const err = await response.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to create issue');
      }
      return response.json();
    },
    onSuccess: async () => {
      await invalidateStudentIssueCaches(queryClient);
      router.push('/student/dashboard');
    },
    onError: (err: Error) => {
      setError(err.message);
      setIsSubmitting(false);
    },
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    setError('');
    const filesArray = Array.from(e.target.files);
    const validFiles: File[] = [];

    for (const file of filesArray) {
      const check = validateImageFileResult(file);
      if (!check.valid) {
        setError(check.error || 'Invalid image file selected.');
        e.target.value = '';
        return;
      }
      validFiles.push(file);
    }

    const countCheck = validateImageCount([
      ...selectedFiles.map((item) => item.file),
      ...validFiles,
    ]);
    if (!countCheck.valid) {
      setError(countCheck.error || 'Too many images attached.');
      e.target.value = '';
      return;
    }

    const newFiles: UploadedFile[] = validFiles.map((file) => ({
      file,
      previewUrl: URL.createObjectURL(file),
      type: 'image',
    }));

    setSelectedFiles((prev) => [...prev, ...newFiles]);
    e.target.value = '';
  };

  const removeFile = (index: number) => {
    setSelectedFiles((prev) => {
      const updated = [...prev];
      URL.revokeObjectURL(updated[index].previewUrl);
      updated.splice(index, 1);
      return updated;
    });
  };

  const useCurrentLocation = () => {
    setError('');
    if (!navigator.geolocation) {
      setError('Your browser does not support location capture. You can enter coordinates manually.');
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLatitude(position.coords.latitude.toFixed(6));
        setLongitude(position.coords.longitude.toFixed(6));
        setIsLocating(false);
      },
      () => {
        setError('Could not access your location. Please allow location access or enter the pin manually.');
        setIsLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const checkDuplicates = async (targetKey: string = duplicateCheckKey): Promise<DuplicateCandidate[]> => {
    const seq = ++duplicateCheckSeqRef.current;
    setIsCheckingDuplicates(true);
    try {
      const params = new URLSearchParams({
        title,
        description,
        category,
        location,
      });
      if (latitude) params.set('latitude', latitude);
      if (longitude) params.set('longitude', longitude);

      const response = await fetchWithAuth(`/api/issues/duplicates?${params.toString()}`);
      if (seq !== duplicateCheckSeqRef.current) {
        return [];
      }

      if (response.ok) {
        const candidates = (await response.json()) as DuplicateCandidate[];
        const normalized = Array.isArray(candidates) ? candidates : [];
        setDuplicateCandidates(normalized);
        checkedDuplicateKeyRef.current = targetKey;
        return normalized;
      }

      setDuplicateCandidates([]);
      checkedDuplicateKeyRef.current = targetKey;
      return [];
    } catch {
      if (seq === duplicateCheckSeqRef.current) {
        setDuplicateCandidates([]);
      }
      return [];
    } finally {
      if (seq === duplicateCheckSeqRef.current) {
        setIsCheckingDuplicates(false);
      }
    }
  };

  useEffect(() => {
    if (!quickMode) return;
    if (location.trim().length < 2) return;
    if (title.trim().length < 5 && description.trim().length < 5) return;

    const currentKey = duplicateCheckKey;
    const timer = setTimeout(() => {
      void checkDuplicates(currentKey);
    }, 400);

    return () => {
      clearTimeout(timer);
    };
  }, [quickMode, duplicateCheckKey]);

  const nextStep = async () => {
    setError('');
    if (step === 1) {
      if (title.trim().length < 5) {
        setError('Title must be at least 5 characters');
        return;
      }
      if (description.trim().length < 10) {
        setError('Description must be at least 10 characters');
        return;
      }
    } else if (step === 2) {
      if (location.trim().length < 2) {
        setError('Location must be at least 2 characters');
        return;
      }
      if ((latitude && !longitude) || (!latitude && longitude)) {
        setError('Please provide both latitude and longitude for the map pin, or leave both blank.');
        return;
      }
      if (latitude && (Number.isNaN(Number(latitude)) || Number(latitude) < -90 || Number(latitude) > 90)) {
        setError('Latitude must be a number between -90 and 90.');
        return;
      }
      if (longitude && (Number.isNaN(Number(longitude)) || Number(longitude) < -180 || Number(longitude) > 180)) {
        setError('Longitude must be a number between -180 and 180.');
        return;
      }
      await checkDuplicates();
    }
    setStep((prev) => prev + 1);
  };

  const prevStep = () => {
    setError('');
    setStep((prev) => prev - 1);
  };

  const supportDuplicate = async (
    issueId: string,
    options?: { markAffected?: boolean }
  ) => {
    setError('');
    setSupportingDuplicateId(issueId);
    try {
      const shouldMarkAffected = options?.markAffected ?? markAffectedOnSupport;
      const parsedLocation = parseLocationHierarchy(
        location.trim() || qrContext?.location || ''
      );
      const building =
        qrContext?.building?.trim() ||
        (parsedLocation.building !== 'Unspecified Building'
          ? parsedLocation.building
          : undefined);
      const floor = parsedLocation.floor ?? undefined;

      const response = await fetchWithAuth(`/api/issues/${issueId}/upvote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'ensure',
          markAffected: shouldMarkAffected,
          ...(building ? { building } : {}),
          ...(floor ? { floor } : {}),
        }),
      });
      if (!response.ok) {
        if (response.status === 401) router.push('/login');
        const err = await response.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to support existing issue');
      }
      await invalidateStudentIssueCaches(queryClient, issueId);
      router.push(`/student/issues/${issueId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to support existing issue');
      setSupportingDuplicateId(null);
    }
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError('');

    if (title.trim().length < 5) {
      setError('Title must be at least 5 characters (or tap a quick symptom chip above).');
      return;
    }
    if (title.trim().length > 100) {
      setError('Title must be at most 100 characters.');
      return;
    }
    if (description.trim().length < 10) {
      setError('Description must be at least 10 characters (or tap a quick symptom chip).');
      return;
    }
    if (location.trim().length < 2) {
      setError('Please scan a room QR sticker or enter the building/location.');
      return;
    }
    const countCheck = validateImageCount(selectedFiles.map((item) => item.file));
    if (!countCheck.valid) {
      setError(countCheck.error || 'Too many images attached.');
      return;
    }

    if (quickMode && checkedDuplicateKeyRef.current !== duplicateCheckKey) {
      const candidates = await checkDuplicates(duplicateCheckKey);
      if (candidates.length > 0) {
        setPendingDuplicateReview(true);
        return;
      }
    }

    setPendingDuplicateReview(false);
    setIsSubmitting(true);

    try {
      const formData = new FormData();
      formData.append('title', title);
      formData.append('description', description);
      formData.append('category', category);
      formData.append('priority', priority);
      formData.append('location', location);
      if (latitude && longitude) {
        formData.append('latitude', latitude);
        formData.append('longitude', longitude);
      }

      selectedFiles.forEach((f) => {
        formData.append('images', f.file);
      });

      createMutation.mutate(formData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred during submission');
      setIsSubmitting(false);
    }
  };

  return {
    state: {
      step,
      quickMode,
      selectedSymptomId,
      title,
      description,
      category,
      priority,
      location,
      latitude,
      longitude,
      selectedFiles,
      duplicateCandidates,
      error,
      isSubmitting,
      isLocating,
      isCheckingDuplicates,
      supportingDuplicateId,
      markAffectedOnSupport,
      pendingDuplicateReview,
      qrContext,
      locationHistory,
      locationHistoryLoading,
    },
    actions: {
      setStep,
      setQuickMode: (nextQuick: boolean) => {
        setQuickMode(nextQuick);
        setPendingDuplicateReview(false);
      },
      setTitle: (nextTitle: string) => {
        setTitle(nextTitle);
        setPendingDuplicateReview(false);
      },
      setDescription: (nextDescription: string) => {
        setDescription(nextDescription);
        setPendingDuplicateReview(false);
      },
      setCategory: (nextCat: string) => {
        setCategory(nextCat);
        setSelectedSymptomId(null);
        setPendingDuplicateReview(false);
      },
      setPriority,
      setLocation: (nextLocation: string) => {
        setLocation(nextLocation);
        setPendingDuplicateReview(false);
      },
      setLatitude: (nextLat: string) => {
        setLatitude(nextLat);
        setPendingDuplicateReview(false);
      },
      setLongitude: (nextLng: string) => {
        setLongitude(nextLng);
        setPendingDuplicateReview(false);
      },
      applyQrContext,
      applyQuickSymptom,
      handleFileChange,
      removeFile,
      useCurrentLocation,
      nextStep,
      prevStep,
      supportDuplicate,
      setMarkAffectedOnSupport,
      handleSubmit,
    },
  };
}
