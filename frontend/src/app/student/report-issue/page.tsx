'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';
import { CreateIssueSchema, CreateIssueDto } from '@smart-campus/shared';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import Topbar from '@/components/layout/topbar';
import Sidebar from '@/components/layout/sidebar';
import { ArrowLeft, ImageIcon, Loader2 } from 'lucide-react';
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

export default function CreateIssuePage() {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('DORMITORY');
  const [priority, setPriority] = useState('MEDIUM');
  const [location, setLocation] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [error, setError] = useState('');

  const createMutation = useMutation({
    mutationFn: async (data: CreateIssueDto) => {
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
    onSuccess: () => router.push('/dashboard'),
    onError: (err: any) => setError(err.message),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const result = CreateIssueSchema.safeParse({
      title,
      description,
      category,
      priority,
      location,
      imageUrl: imageUrl || undefined,
    });
    if (!result.success) {
      setError(result.error.errors[0].message);
      return;
    }
    createMutation.mutate(result.data);
  };

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main className="flex-1 ml-[240px]">
        <Topbar title="Report Issue" subtitle="Submit a new campus facility issue" />

        <div className="p-6 max-w-2xl">
          <Link href="/dashboard" className="inline-flex items-center gap-2 text-[13px] font-medium text-muted-foreground hover:text-foreground transition-colors mb-6">
            <ArrowLeft className="w-4 h-4" /> Back to Dashboard
          </Link>

          <Card className="border-border shadow-sm">
            <CardHeader className="pb-4">
              <CardTitle className="text-[20px] font-bold">New Issue Report</CardTitle>
              <CardDescription className="text-[14px]">
                Provide as much detail as possible so we can resolve this quickly.
              </CardDescription>
            </CardHeader>
            <form onSubmit={handleSubmit}>
              <CardContent className="space-y-5">
                {error && (
                  <div className="p-3 text-[13px] font-medium text-destructive bg-destructive/10 rounded-lg border border-destructive/20">
                    {error}
                  </div>
                )}

                {/* Title */}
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

                {/* Description */}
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

                {/* Category + Priority */}
                <div className="grid grid-cols-2 gap-4">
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

                {/* Location */}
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

                {/* Image URL */}
                <div className="space-y-2">
                  <Label className="text-[13px] font-medium">Photo Evidence (Optional)</Label>
                  <div className="relative">
                    <ImageIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      placeholder="Paste image URL..."
                      className="h-10 pl-9"
                      value={imageUrl}
                      onChange={(e) => setImageUrl(e.target.value)}
                    />
                  </div>
                </div>

                {/* Actions */}
                <div className="flex justify-end gap-3 pt-4 border-t border-border">
                  <Link href="/dashboard">
                    <Button type="button" variant="ghost" className="h-10 rounded-lg text-[13px]">Cancel</Button>
                  </Link>
                  <Button
                    type="submit"
                    className="h-10 rounded-lg text-[13px] font-semibold px-6"
                    disabled={createMutation.isPending}
                  >
                    {createMutation.isPending ? (
                      <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Submitting...</>
                    ) : (
                      'Submit Report'
                    )}
                  </Button>
                </div>
              </CardContent>
            </form>
          </Card>
        </div>
      </main>
    </div>
  );
}
