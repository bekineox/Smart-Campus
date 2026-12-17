'use client';

import { Suspense, useState } from 'react';
import { ArrowLeft, Loader2, QrCode, Zap } from 'lucide-react';
import PageTopbar from '@/components/layout/page-topbar';
import { PageContainer } from '@/components/layout/page-container';
import {
  PageHeader,
  PageHeaderActions,
  PageHeaderDescription,
  PageHeaderHeading,
} from '@/components/layout/page-header';
import { Button, ButtonLink } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { CreateIssueDetailsStep } from '@/features/issues/components/create/CreateIssueDetailsStep';
import { CreateIssueLocationStep } from '@/features/issues/components/create/CreateIssueLocationStep';
import { CreateIssueEvidenceStep } from '@/features/issues/components/create/CreateIssueEvidenceStep';
import { DuplicateCandidatesList } from '@/features/issues/components/create/DuplicateCandidatesList';
import { CreateIssueStepIndicator } from '@/features/issues/components/create/CreateIssueStepIndicator';
import { ScannedLocationBanner } from '@/features/issues/components/create/ScannedLocationBanner';
import { QuickReportExpressCard } from '@/features/issues/components/create/QuickReportExpressCard';
import { QrAssetScannerDialog } from '@/features/issues/components/QrAssetScannerDialog';
import { useCreateIssue } from '@/features/issues/hooks/useCreateIssue';

function CreateIssueContent() {
  const { state, actions } = useCreateIssue();
  const [scannerOpen, setScannerOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      <PageTopbar title="Report Issue" subtitle="Submit a new campus facility issue" />

      <PageContainer size="narrow">
        <PageHeader>
          <div>
            <PageHeaderHeading>Report an Issue</PageHeaderHeading>
            <PageHeaderDescription>
              Scan an asset QR sticker for a 15-second quick report, or fill out the guided steps below.
            </PageHeaderDescription>
          </div>
          <PageHeaderActions>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setScannerOpen(true)}
              className="gap-1.5 border-primary/30 bg-primary/5 text-primary hover:bg-primary/10"
            >
              <QrCode className="h-3.5 w-3.5" />
              Scan Asset QR
            </Button>
            {!state.quickMode && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => actions.setQuickMode(true)}
                className="gap-1.5"
              >
                <Zap className="h-3.5 w-3.5 text-amber-500" />
                15-Sec Quick Mode
              </Button>
            )}
            <ButtonLink href="/student/dashboard" variant="outline" size="sm" className="gap-1.5">
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Dashboard
            </ButtonLink>
          </PageHeaderActions>
        </PageHeader>

        <ScannedLocationBanner
          qrContext={state.qrContext}
          history={state.locationHistory}
          isLoading={state.locationHistoryLoading}
          supportingId={state.supportingDuplicateId}
          onSupportIssue={actions.supportDuplicate}
          onEditLocation={() => {
            actions.setQuickMode(false);
            actions.setStep(2);
          }}
        />

        {state.quickMode ? (
          <QuickReportExpressCard
            qrContext={state.qrContext}
            category={state.category}
            setCategory={actions.setCategory}
            title={state.title}
            setTitle={actions.setTitle}
            description={state.description}
            setDescription={actions.setDescription}
            location={state.location}
            setLocation={actions.setLocation}
            priority={state.priority}
            setPriority={actions.setPriority}
            selectedSymptomId={state.selectedSymptomId}
            onApplySymptom={actions.applyQuickSymptom}
            selectedFiles={state.selectedFiles}
            handleFileChange={actions.handleFileChange}
            removeFile={actions.removeFile}
            error={state.error}
            isSubmitting={state.isSubmitting}
            duplicateCandidates={state.duplicateCandidates}
            isCheckingDuplicates={state.isCheckingDuplicates}
            supportingDuplicateId={state.supportingDuplicateId}
            pendingDuplicateReview={state.pendingDuplicateReview}
            onSupportDuplicate={actions.supportDuplicate}
            markAffectedOnSupport={state.markAffectedOnSupport}
            onMarkAffectedChange={actions.setMarkAffectedOnSupport}
            onOpenScanner={() => setScannerOpen(true)}
            onSubmit={() => actions.handleSubmit()}
            onSwitchToFullForm={() => actions.setQuickMode(false)}
          />
        ) : (
          <>
            <CreateIssueStepIndicator step={state.step} />

            <Card className="border-border">
              <CardHeader className="pb-4">
                <CardTitle className="text-[18px] font-semibold">
                  {state.step === 1 && 'Issue Details'}
                  {state.step === 2 && 'Location & Priority'}
                  {state.step === 3 && 'Duplicate Check & Evidence'}
                </CardTitle>
                <CardDescription className="text-[13px]">
                  {state.step === 1 && 'Pick a category and quick-fill symptom or describe what needs attention.'}
                  {state.step === 2 && 'Select a campus zone or room and set the urgency level.'}
                  {state.step === 3 &&
                    'Review similar active tickets you can support instead, or attach photos and submit.'}
                </CardDescription>
              </CardHeader>

              <form onSubmit={(e) => e.preventDefault()}>
                <CardContent className="space-y-5">
                  {state.error && (
                    <div className="rounded-lg border border-destructive/25 bg-destructive/10 p-3 text-[13px] font-medium text-destructive">
                      {state.error}
                    </div>
                  )}

                  {state.step === 1 && (
                    <CreateIssueDetailsStep
                      title={state.title}
                      setTitle={actions.setTitle}
                      description={state.description}
                      setDescription={actions.setDescription}
                      category={state.category}
                      setCategory={actions.setCategory}
                      selectedSymptomId={state.selectedSymptomId}
                      onApplySymptom={actions.applyQuickSymptom}
                    />
                  )}

              {state.step === 2 && (
                <CreateIssueLocationStep
                  location={state.location}
                  setLocation={actions.setLocation}
                  latitude={state.latitude}
                  setLatitude={actions.setLatitude}
                  longitude={state.longitude}
                  setLongitude={actions.setLongitude}
                  priority={state.priority}
                  setPriority={actions.setPriority}
                  useCurrentLocation={actions.useCurrentLocation}
                  isLocating={state.isLocating}
                />
              )}

              {state.step === 3 && (
                <div className="space-y-5">
                  {state.isCheckingDuplicates && (
                    <div className="flex items-center gap-2 rounded-lg border border-border bg-secondary/20 p-3 text-[13px] text-muted-foreground">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Checking for similar active reports...
                    </div>
                  )}
                  {state.duplicateCandidates.length > 0 && (
                    <DuplicateCandidatesList
                      candidates={state.duplicateCandidates}
                      supportingId={state.supportingDuplicateId}
                      onSupportDuplicate={actions.supportDuplicate}
                      markAffected={state.markAffectedOnSupport}
                      onMarkAffectedChange={actions.setMarkAffectedOnSupport}
                    />
                  )}
                  <CreateIssueEvidenceStep
                    selectedFiles={state.selectedFiles}
                    handleFileChange={actions.handleFileChange}
                    removeFile={actions.removeFile}
                  />
                </div>
              )}

              <div className="mt-5 flex justify-between gap-3 border-t border-border pt-4">
                {state.step > 1 ? (
                  <Button
                    type="button"
                    variant="outline"
                    className="h-11 flex-1 text-[13px] sm:h-9 sm:flex-none"
                    onClick={actions.prevStep}
                    disabled={state.isSubmitting || Boolean(state.supportingDuplicateId)}
                  >
                    Back
                  </Button>
                ) : (
                  <ButtonLink
                    href="/student/dashboard"
                    variant="ghost"
                    className="h-11 flex-1 text-[13px] sm:h-9 sm:flex-none"
                  >
                    Cancel
                  </ButtonLink>
                )}

                {state.step < 3 ? (
                  <Button
                    type="button"
                    className="ml-auto h-11 flex-1 px-5 text-[13px] font-semibold sm:h-9 sm:flex-none"
                    onClick={actions.nextStep}
                    disabled={state.isCheckingDuplicates}
                  >
                    {state.isCheckingDuplicates ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Checking...
                      </>
                    ) : (
                      'Next'
                    )}
                  </Button>
                ) : (
                  <Button
                    type="button"
                    className="ml-auto h-11 flex-1 px-5 text-[13px] font-semibold sm:h-9 sm:flex-none"
                    onClick={actions.handleSubmit}
                    disabled={state.isSubmitting || Boolean(state.supportingDuplicateId)}
                  >
                    {state.isSubmitting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Submitting...
                      </>
                    ) : (
                      'Submit New Report'
                    )}
                  </Button>
                )}
              </div>
              </CardContent>
            </form>
          </Card>
          </>
        )}

        <QrAssetScannerDialog
          open={scannerOpen}
          onClose={() => setScannerOpen(false)}
          onScanSuccess={(result) => {
            actions.applyQrContext(result.context, true);
            setScannerOpen(false);
          }}
        />
      </PageContainer>
    </div>
  );
}

export default function CreateIssuePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background">
          <PageTopbar title="Report Issue" subtitle="Submit a new campus facility issue" />
          <PageContainer size="narrow">
            <div className="flex min-h-[40vh] items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          </PageContainer>
        </div>
      }
    >
      <CreateIssueContent />
    </Suspense>
  );
}
