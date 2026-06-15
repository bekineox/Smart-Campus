'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';
import { CreateIssueSchema } from '@smart-campus/shared';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import Topbar from '@/components/layout/topbar';
import { ArrowLeft, Loader2, Upload, Trash2, FileImage, FileVideo, Check, Play } from 'lucide-react';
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

export default function CreateIssuePage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('DORMITORY');
  const [priority, setPriority] = useState('MEDIUM');
  const [location, setLocation] = useState('');
  const [selectedFiles, setSelectedFiles] = useState<UploadedFile[]>([]);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Mutation to create the issue in DB
  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:3001/api/issues', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        if (response.status === 401) router.push('/login');
        const err = await response.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to create issue');
      }
      return response.json();
    },
    onSuccess: () => router.push('/student/dashboard'),
    onError: (err: any) => {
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

  const nextStep = () => {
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
      let uploadedUrlsString = '';

      if (selectedFiles.length > 0) {
        const formData = new FormData();
        selectedFiles.forEach((f) => {
          formData.append('files', f.file);
        });

        const token = localStorage.getItem('token');
        const uploadRes = await fetch('http://localhost:3001/api/issues/upload', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        });

        if (!uploadRes.ok) {
          throw new Error('Failed to upload evidence files');
        }

        const uploadedFilesData = await uploadRes.json();
        // Serialize the array of file objects to save multiple files
        uploadedUrlsString = JSON.stringify(uploadedFilesData);
      }

      const payload = {
        title,
        description,
        category,
        priority,
        location,
        imageUrl: uploadedUrlsString || undefined,
      };

      const result = CreateIssueSchema.safeParse(payload);
      if (!result.success) {
        setError(result.error.errors[0].message);
        setIsSubmitting(false);
        return;
      }

      createMutation.mutate(result.data);
    } catch (err: any) {
      setError(err.message || 'An error occurred during submission');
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
                  <div className="space-y-2">
                    <Label className="text-[13px] font-medium">Select Media Files</Label>
                    
                    <div className="border-2 border-dashed border-border rounded-xl p-8 flex flex-col items-center justify-center bg-secondary/10 hover:bg-secondary/20 transition-colors cursor-pointer relative group">
                      <input
                        type="file"
                        multiple
                        accept="image/*,video/*"
                        onChange={handleFileChange}
                        className="absolute inset-0 opacity-0 cursor-pointer"
                      />
                      <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                        <Upload className="w-6 h-6 text-primary" />
                      </div>
                      <p className="text-[14px] font-semibold text-foreground">Click to upload photos or videos</p>
                      <p className="text-[12px] text-muted-foreground mt-1">Accepts images and videos (optional)</p>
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
                              className="absolute top-2 right-2 bg-destructive text-destructive-foreground p-1.5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:scale-105 shadow-sm"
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
                  >
                    Next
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
