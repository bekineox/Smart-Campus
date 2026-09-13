'use client';

import { fetchWithAuth } from '@/lib/api';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import Topbar from '@/components/layout/topbar';
import { ArrowLeft, Loader2, Upload, Trash2, FileImage, FileVideo, Check, Play, MapPinned, Navigation, AlertTriangle, ExternalLink } from 'lucide-react';
import Link from 'next/link';

const CATEGORIES = [
  { value: 'DORMITORY', label: '🏠 Dormitory' },
  { value: 'WATER', label: '💧 Water' },
  { value: 'ELECTRICITY', label: '⚡ Electricity' },
  { value: 'CLASSROOM', label: '📚 Classroom' },
  { value: 'CAFETERIA', label: '🍽️ Cafeteria' },
  { value: 'ENVIRONMENT', label: '🌿 Environment' },
  { value: 'SECURITY', label: '🔒 Security' },
];

const PRIORITIES = [
  { value: 'LOW', label: 'Low' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HIGH', label: 'High' },
  { value: 'CRITICAL', label: 'Critical' },
];

interface UploadedFile {
  file: File;
  previewUrl: string;
  type: 'image' | 'video';
}

type DuplicateCandidate = {
  id: string;
  title: string;
  status: string;
  location: string;
  duplicateScore: number;
  duplicateReasons?: string[];
  distanceMeters?: number | null;
};

export default function CreateIssuePage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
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

  // Mutation to create the issue with multipart form data
  const createMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      const token = localStorage.getItem('token');
      const response = await fetchWithAuth('/api/issues', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });
      if (!response.ok) {
        if (response.status === 401) router.push('/login');
        const err = await response.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to create issue');
      }
      return response.json();
    },
    onSuccess: () => router.push('/student/dashboard'),
    onError: (err: Error) => {
      setError(err.message);
      setIsSubmitting(false);
    },
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const filesArray = Array.from(e.target.files);
    
    const newFiles = filesArray.map((file) => {
      const type = file.type.startsWith('video/') ? 'video' : 'image';
      return {
        file,
        previewUrl: URL.createObjectURL(file),
        type: type as 'image' | 'video',
      };
    });

    setSelectedFiles((prev) => [...prev, ...newFiles]);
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

  const checkDuplicates = async () => {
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
      if (response.ok) {
        setDuplicateCandidates(await response.json());
      } else {
        setDuplicateCandidates([]);
      }
    } catch {
      setDuplicateCandidates([]);
    } finally {
      setIsCheckingDuplicates(false);
    }
  };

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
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

  return (
    <>
      <Topbar title="Report Issue" subtitle="Submit a new campus facility issue" />

      <div className="p-6 max-w-2xl mx-auto">
        <Link href="/student/dashboard" className="inline-flex items-center gap-2 text-[13px] font-medium text-muted-foreground hover:text-foreground transition-colors mb-6">
          <ArrowLeft className="w-4 h-4" /> Back to Dashboard
        </Link>

        {/* Step Indicator */}
        <div className="flex items-center justify-between mb-8 bg-card border border-border p-4 rounded-xl">
          <div className="flex items-center gap-2">
            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-[12px] font-bold ${
              step >= 1 ? 'bg-primary text-primary-foreground' : 'bg-secondary text-muted-foreground'
            }`}>
              {step > 1 ? <Check className="w-4 h-4" /> : '1'}
            </div>
            <span className={`text-[13px] font-semibold ${step >= 1 ? 'text-foreground' : 'text-muted-foreground'}`}>Details</span>
          </div>
          <div className="h-px bg-border flex-1 mx-4" />
          <div className="flex items-center gap-2">
            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-[12px] font-bold ${
              step >= 2 ? 'bg-primary text-primary-foreground' : 'bg-secondary text-muted-foreground'
            }`}>
              {step > 2 ? <Check className="w-4 h-4" /> : '2'}
            </div>
            <span className={`text-[13px] font-semibold ${step >= 2 ? 'text-foreground' : 'text-muted-foreground'}`}>Context</span>
          </div>
          <div className="h-px bg-border flex-1 mx-4" />
          <div className="flex items-center gap-2">
            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-[12px] font-bold ${
              step >= 3 ? 'bg-primary text-primary-foreground' : 'bg-secondary text-muted-foreground'
            }`}>
              3
            </div>
            <span className={`text-[13px] font-semibold ${step >= 3 ? 'text-foreground' : 'text-muted-foreground'}`}>Evidence</span>
          </div>
        </div>

        <Card className="border-border shadow-sm">
          <CardHeader className="pb-4">
            <CardTitle className="text-[20px] font-bold">
              {step === 1 && 'Issue Details'}
              {step === 2 && 'Location & Priority'}
              {step === 3 && 'Upload Evidence'}
            </CardTitle>
            <CardDescription className="text-[14px]">
              {step === 1 && 'Briefly describe what facilities require attention.'}
              {step === 2 && 'Specify where the issue is and set the urgency level.'}
              {step === 3 && 'Provide photos or videos (optional) of the issue.'}
            </CardDescription>
          </CardHeader>
          <form onSubmit={(e) => e.preventDefault()}>
            <CardContent className="space-y-5">
              {error && (
                <div className="p-3 text-[13px] font-medium text-destructive bg-destructive/10 rounded-lg border border-destructive/20">
                  {error}
                </div>
              )}

              {/* Step 1 Content */}
              {step === 1 && (
                <div className="space-y-5">
                  <div className="space-y-2">
                    <Label className="text-[13px] font-medium">Issue Title</Label>
                    <Input
                      placeholder="e.g. Broken AC in Library Room 3"
                      className="h-10"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label className="text-[13px] font-medium">Description</Label>
                    <Textarea
                      placeholder="Describe the issue in detail..."
                      className="min-h-[120px] resize-none"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label className="text-[13px] font-medium">Category</Label>
                    <select
                      className="flex h-10 w-full rounded-lg border border-input bg-card px-3 text-[13px] focus:outline-none focus:ring-1 focus:ring-ring"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c.value} value={c.value}>{c.label}</option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {/* Step 2 Content */}
              {step === 2 && (
                <div className="space-y-5">
                  <div className="space-y-2">
                    <Label className="text-[13px] font-medium">Location</Label>
                    <Input
                      placeholder="e.g. Dorm A, Block B, Room 203"
                      className="h-10"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      required
                    />
                  </div>

                  <div className="rounded-xl border border-border bg-secondary/10 p-4 space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <Label className="text-[13px] font-medium flex items-center gap-2">
                          <MapPinned className="w-4 h-4 text-primary" /> Optional Map Pin
                        </Label>
                        <p className="mt-1 text-[12px] text-muted-foreground">
                          Add a GPS pin so staff can locate outdoor, road, security, or building-zone issues faster.
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        className="h-9 shrink-0 text-[12px]"
                        onClick={useCurrentLocation}
                        disabled={isLocating}
                      >
                        {isLocating ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Navigation className="mr-1.5 h-3.5 w-3.5" />}
                        Use My Location
                      </Button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <Label className="text-[12px] text-muted-foreground">Latitude</Label>
                        <Input
                          inputMode="decimal"
                          placeholder="e.g. 9.030127"
                          value={latitude}
                          onChange={(e) => setLatitude(e.target.value)}
                          className="h-9"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-[12px] text-muted-foreground">Longitude</Label>
                        <Input
                          inputMode="decimal"
                          placeholder="e.g. 38.765214"
                          value={longitude}
                          onChange={(e) => setLongitude(e.target.value)}
                          className="h-9"
                        />
                      </div>
                    </div>

                    {latitude && longitude && !Number.isNaN(Number(latitude)) && !Number.isNaN(Number(longitude)) && (
                      <div className="relative overflow-hidden rounded-lg border border-primary/20 bg-[linear-gradient(135deg,rgba(27,79,216,0.12)_25%,transparent_25%),linear-gradient(225deg,rgba(27,79,216,0.12)_25%,transparent_25%),linear-gradient(45deg,rgba(27,79,216,0.12)_25%,transparent_25%),linear-gradient(315deg,rgba(27,79,216,0.12)_25%,#fff_25%)] bg-[length:24px_24px] p-4">
                        <div className="flex items-center justify-between gap-3 rounded-lg bg-background/90 p-3 backdrop-blur-sm">
                          <div className="flex items-center gap-2 text-[12px] font-semibold text-foreground">
                            <MapPinned className="h-4 w-4 text-primary" /> Pin set at {Number(latitude).toFixed(5)}, {Number(longitude).toFixed(5)}
                          </div>
                          <a
                            href={`https://www.google.com/maps?q=${encodeURIComponent(`${latitude},${longitude}`)}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[12px] font-semibold text-primary hover:underline"
                          >
                            Open map <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label className="text-[13px] font-medium">Priority</Label>
                    <select
                      className="flex h-10 w-full rounded-lg border border-input bg-card px-3 text-[13px] focus:outline-none focus:ring-1 focus:ring-ring"
                      value={priority}
                      onChange={(e) => setPriority(e.target.value)}
                    >
                      {PRIORITIES.map((p) => (
                        <option key={p.value} value={p.value}>{p.label}</option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {/* Step 3 Content */}
              {step === 3 && (
                <div className="space-y-5">
                  {isCheckingDuplicates && (
                    <div className="rounded-lg border border-border bg-secondary/20 p-3 text-[13px] text-muted-foreground">
                      Checking for similar active reports...
                    </div>
                  )}

                  {duplicateCandidates.length > 0 && (
                    <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 space-y-3">
                      <div className="flex items-start gap-2">
                        <AlertTriangle className="mt-0.5 h-4 w-4 text-amber-600" />
                        <div>
                          <p className="text-[13px] font-bold text-foreground">Possible duplicate reports found</p>
                          <p className="text-[12px] text-muted-foreground">
                            If one of these is the same issue, open it and support/mark affected instead of creating another report.
                          </p>
                        </div>
                      </div>
                      <div className="space-y-2">
                        {duplicateCandidates.map((candidate) => (
                          <Link
                            key={candidate.id}
                            href={`/student/issues/${candidate.id}`}
                            className="block rounded-lg border border-border bg-card p-3 transition-colors hover:border-primary/40"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <p className="truncate text-[13px] font-semibold text-foreground">{candidate.title}</p>
                                <p className="mt-1 text-[12px] text-muted-foreground">{candidate.location}</p>
                                <p className="mt-1 text-[11px] font-medium text-muted-foreground">
                                  {(candidate.duplicateReasons ?? []).join(' • ')}
                                  {candidate.distanceMeters != null ? ` • ${candidate.distanceMeters}m away` : ''}
                                </p>
                              </div>
                              <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold text-amber-700">
                                {candidate.duplicateScore}% match
                              </span>
                            </div>
                          </Link>
                        ))}
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        Not the same issue? Continue and submit your new report below.
                      </p>
                    </div>
                  )}

                  <div className="space-y-2">
                    <Label className="text-[13px] font-medium">Select Media Files</Label>
                    
                    <div className="border-2 border-dashed border-border rounded-xl p-8 flex flex-col items-center justify-center bg-secondary/10 hover:bg-secondary/20 transition-colors cursor-pointer relative group">
                      <input
                        type="file"
                        multiple
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        onChange={handleFileChange}
                        className="absolute inset-0 opacity-0 cursor-pointer"
                      />
                      <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                        <Upload className="w-6 h-6 text-primary" />
                      </div>
                      <p className="text-[14px] font-semibold text-foreground">Click to upload photos</p>
                      <p className="text-[12px] text-muted-foreground mt-1">JPEG, PNG, WebP, or GIF · max 5 images · 5MB each</p>
                    </div>
                  </div>

                  {/* Preview Grid */}
                  {selectedFiles.length > 0 && (
                    <div className="space-y-3">
                      <Label className="text-[13px] font-medium">Selected Files Preview</Label>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                        {selectedFiles.map((fileObj, idx) => (
                          <div key={idx} className="relative aspect-square rounded-lg overflow-hidden border border-border group bg-secondary/30 flex items-center justify-center">
                            {fileObj.type === 'image' ? (
                              <img
                                src={fileObj.previewUrl}
                                alt="evidence preview"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full relative flex items-center justify-center bg-black">
                                <video
                                  src={fileObj.previewUrl}
                                  className="w-full h-full object-cover opacity-80"
                                />
                                <div className="absolute inset-0 flex items-center justify-center">
                                  <div className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center border border-white/30">
                                    <Play className="w-5 h-5 text-white fill-white" />
                                  </div>
                                </div>
                              </div>
                            )}

                            {/* Badge file type */}
                            <div className="absolute bottom-2 left-2 bg-black/60 backdrop-blur-sm px-2 py-0.5 rounded text-[10px] text-white flex items-center gap-1">
                              {fileObj.type === 'image' ? <FileImage className="w-3 h-3" /> : <FileVideo className="w-3 h-3" />}
                              <span className="capitalize">{fileObj.type}</span>
                            </div>

                            {/* Delete Button */}
                            <button
                              type="button"
                              onClick={() => removeFile(idx)}
                              className="absolute top-2 right-2 bg-destructive text-destructive-foreground p-1.5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:scale-105 shadow-sm focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive focus-visible:ring-offset-2" aria-label={`Remove file ${idx + 1}`} title="Remove file"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Navigation Actions */}
              <div className="flex justify-between gap-3 pt-4 border-t border-border">
                {step > 1 ? (
                  <Button
                    type="button"
                    variant="outline"
                    className="h-10 rounded-lg text-[13px]"
                    onClick={prevStep}
                    disabled={isSubmitting}
                  >
                    Back
                  </Button>
                ) : (
                  <Link href="/student/dashboard">
                    <Button type="button" variant="ghost" className="h-10 rounded-lg text-[13px]">Cancel</Button>
                  </Link>
                )}

                {step < 3 ? (
                  <Button
                    type="button"
                    className="h-10 rounded-lg text-[13px] font-semibold px-6 ml-auto"
                    onClick={nextStep}
                    disabled={isCheckingDuplicates}
                  >
                    {isCheckingDuplicates ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Checking...</> : 'Next'}
                  </Button>
                ) : (
                  <Button
                    type="button"
                    className="h-10 rounded-lg text-[13px] font-semibold px-6 ml-auto"
                    onClick={handleSubmit}
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? (
                      <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Submitting...</>
                    ) : (
                      'Submit Report'
                    )}
                  </Button>
                )}
              </div>
            </CardContent>
          </form>
        </Card>
      </div>
    </>
  );
}
