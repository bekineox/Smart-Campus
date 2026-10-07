'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import Topbar from '@/components/layout/topbar';
import { ArrowLeft, Loader2 } from 'lucide-react';
import Link from 'next/link';

import { useCreateIssue } from '@/features/issues/hooks/useCreateIssue';
import { CreateIssueStepIndicator } from '@/features/issues/components/create/CreateIssueStepIndicator';
import { CreateIssueDetailsStep } from '@/features/issues/components/create/CreateIssueDetailsStep';
import { CreateIssueLocationStep } from '@/features/issues/components/create/CreateIssueLocationStep';
import { CreateIssueEvidenceStep } from '@/features/issues/components/create/CreateIssueEvidenceStep';
import { DuplicateCandidatesList } from '@/features/issues/components/create/DuplicateCandidatesList';

export default function CreateIssuePage() {
  const { state, actions } = useCreateIssue();
  const {
    step, title, description, category, priority, location, latitude, longitude,
    selectedFiles, duplicateCandidates, error, isSubmitting, isLocating, isCheckingDuplicates
  } = state;
  const {
    setTitle, setDescription, setCategory, setPriority, setLocation, setLatitude, setLongitude,
    handleFileChange, removeFile, useCurrentLocation, nextStep, prevStep, handleSubmit
  } = actions;

  return (
    <>
      <Topbar title="Report Issue" subtitle="Submit a new campus facility issue" />

      <div className="p-6 max-w-2xl mx-auto">
        <Link href="/student/dashboard" className="inline-flex items-center gap-2 text-[13px] font-medium text-muted-foreground hover:text-foreground transition-colors mb-6">
          <ArrowLeft className="w-4 h-4" /> Back to Dashboard
        </Link>

        <CreateIssueStepIndicator step={step} />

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

              {step === 1 && (
                <CreateIssueDetailsStep
                  title={title}
                  setTitle={setTitle}
                  description={description}
                  setDescription={setDescription}
                  category={category}
                  setCategory={setCategory}
                />
              )}

              {step === 2 && (
                <CreateIssueLocationStep
                  location={location}
                  setLocation={setLocation}
                  latitude={latitude}
                  setLatitude={setLatitude}
                  longitude={longitude}
                  setLongitude={setLongitude}
                  priority={priority}
                  setPriority={setPriority}
                  useCurrentLocation={useCurrentLocation}
                  isLocating={isLocating}
                />
              )}

              {step === 3 && (
                <>
                  {isCheckingDuplicates && (
                    <div className="rounded-lg border border-border bg-secondary/20 p-3 text-[13px] text-muted-foreground">
                      Checking for similar active reports...
                    </div>
                  )}
                  <DuplicateCandidatesList candidates={duplicateCandidates} />
                  <CreateIssueEvidenceStep
                    selectedFiles={selectedFiles}
                    handleFileChange={handleFileChange}
                    removeFile={removeFile}
                  />
                </>
              )}

              {/* Navigation Actions */}
              <div className="flex justify-between gap-3 pt-4 border-t border-border mt-5">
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
