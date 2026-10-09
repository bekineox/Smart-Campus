'use client';

import { fetchWithAuth } from '@/lib/api';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import Topbar from '@/components/layout/topbar';
import { ArrowLeft, Loader2, Check } from 'lucide-react';
import Link from 'next/link';

import { ReportIssueDetails } from '@/features/issues/components/report-issue/report-issue-details';
import { ReportIssueContext } from '@/features/issues/components/report-issue/report-issue-context';
import { ReportIssueEvidence } from '@/features/issues/components/report-issue/report-issue-evidence';
import { UploadedFile, DuplicateCandidate } from '@/features/issues/components/report-issue/constants';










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
                <ReportIssueDetails
                  title={title}
                  setTitle={setTitle}
                  description={description}
                  setDescription={setDescription}
                  category={category}
                  setCategory={setCategory}
                />
              )}

              {/* Step 2 Content */}
              {step === 2 && (
                <ReportIssueContext
                  location={location}
                  setLocation={setLocation}
                  latitude={latitude}
                  setLatitude={setLatitude}
                  longitude={longitude}
                  setLongitude={setLongitude}
                  priority={priority}
                  setPriority={setPriority}
                />
              )}

              {/* Step 3 Content */}
              {step === 3 && (
                <ReportIssueEvidence
                  duplicateCandidates={duplicateCandidates}
                  isCheckingDuplicates={isCheckingDuplicates}
                  selectedFiles={selectedFiles}
                  handleFileChange={handleFileChange}
                  removeFile={removeFile}
                />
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
