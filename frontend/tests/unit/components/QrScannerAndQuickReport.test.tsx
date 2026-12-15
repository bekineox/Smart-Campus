import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { resolveQrInputToReportParams } from '@/features/issues/utils/qr-location';
import {
  buildQuickSymptomDraft,
  getQuickSymptomsForCategory,
} from '@/features/issues/utils/quick-report-presets';
import { QrAssetScannerDialog } from '@/features/issues/components/QrAssetScannerDialog';
import { QuickReportExpressCard } from '@/features/issues/components/create/QuickReportExpressCard';

describe('QR Resolution, Quick Symptom Presets & Express Quick Report', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('resolves full QR URLs and direct asset codes like ASSET-SCI-204', () => {
    const byCode = resolveQrInputToReportParams('asset-sci-204');
    expect(byCode.ok).toBe(true);
    if (byCode.ok) {
      expect(byCode.context.assetId).toBe('ASSET-SCI-204');
      expect(byCode.context.building).toBe('Science Building');
      expect(byCode.context.category).toBe('CLASSROOM');
      expect(byCode.path).toContain('/student/report-issue?');
      expect(byCode.path).toContain('assetId=ASSET-SCI-204');
      expect(byCode.path).toContain('quick=1');
    }

    const byUrl = resolveQrInputToReportParams(
      'https://smart-campus.app/report-issue?building=Main+Library&room=3rd+Floor&assetId=ASSET-LIB-3F-AC&category=ELECTRICITY'
    );
    expect(byUrl.ok).toBe(true);
    if (byUrl.ok) {
      expect(byUrl.context.building).toBe('Main Library');
      expect(byUrl.context.category).toBe('ELECTRICITY');
    }

    const invalid = resolveQrInputToReportParams('UNKNOWN-999');
    expect(invalid.ok).toBe(false);
  });

  it('provides category symptom chips and builds asset-aware issue drafts', () => {
    const electricSymptoms = getQuickSymptomsForCategory('ELECTRICITY');
    expect(electricSymptoms.some((s) => s.label === 'Flickering light')).toBe(true);
    expect(electricSymptoms.some((s) => s.label === 'AC not cooling')).toBe(true);

    const waterSymptoms = getQuickSymptomsForCategory('WATER');
    expect(waterSymptoms.some((s) => s.label === 'Leaking faucet')).toBe(true);

    const dormSymptoms = getQuickSymptomsForCategory('DORMITORY');
    expect(dormSymptoms.some((s) => s.label === 'Broken lock')).toBe(true);

    const acPreset = electricSymptoms.find((s) => s.label === 'AC not cooling')!;
    const draft = buildQuickSymptomDraft(acPreset, {
      building: 'Main Library',
      room: '3rd Floor',
      assetId: 'ASSET-LIB-3F-AC',
      assetLabel: 'HVAC / AC Unit',
      location: 'Main Library, 3rd Floor [ASSET-LIB-3F-AC]',
    });

    expect(draft.title).toContain('AC / ventilation not cooling');
    expect(draft.title).toContain('Main Library');
    expect(draft.description).toContain('ASSET-LIB-3F-AC');
    expect(draft.priority).toBe('HIGH');
  });

  it('QrAssetScannerDialog requests getUserMedia, stops tracks cleanly, and supports manual lookup', async () => {
    const stopTrack = vi.fn();
    const getUserMedia = vi.fn().mockResolvedValue({
      getTracks: () => [{ stop: stopTrack }],
    });

    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia },
    });

    const onScanSuccess = vi.fn();
    const onClose = vi.fn();

    render(
      <QrAssetScannerDialog
        open
        onClose={onClose}
        onScanSuccess={onScanSuccess}
      />
    );

    await waitFor(() => {
      expect(getUserMedia).toHaveBeenCalledWith(
        expect.objectContaining({
          video: expect.objectContaining({
            facingMode: { ideal: 'environment' },
          }),
        })
      );
    });

    const input = screen.getByLabelText('Or enter asset code manually');
    fireEvent.change(input, { target: { value: 'ASSET-SCI-204' } });
    fireEvent.click(screen.getByRole('button', { name: 'Look Up' }));

    expect(onScanSuccess).toHaveBeenCalledWith(
      expect.objectContaining({
        ok: true,
        path: expect.stringContaining('assetId=ASSET-SCI-204'),
      })
    );
    expect(stopTrack).toHaveBeenCalled();
  });

  it('QuickReportExpressCard fills symptom in 1 tap and submits report', () => {
    const setCategory = vi.fn();
    const setTitle = vi.fn();
    const setDescription = vi.fn();
    const setLocation = vi.fn();
    const setPriority = vi.fn();
    const onApplySymptom = vi.fn();
    const onSubmit = vi.fn();

    render(
      <QuickReportExpressCard
        qrContext={{
          building: 'Main Library',
          room: '3rd Floor Study Wing (AC Zone)',
          assetId: 'ASSET-LIB-3F-AC',
          assetLabel: 'HVAC / AC Unit',
          location: 'Main Library, 3rd Floor Study Wing (AC Zone) [ASSET-LIB-3F-AC]',
          category: 'ELECTRICITY',
          latitude: '9.035200',
          longitude: '38.761400',
          suggestedTitle: 'HVAC / AC Unit issue in Main Library',
          isPreFilled: true,
        }}
        category="ELECTRICITY"
        setCategory={setCategory}
        title="AC / ventilation not cooling — Main Library"
        setTitle={setTitle}
        description="Cooling unit is blowing warm air."
        setDescription={setDescription}
        location="Main Library, 3rd Floor Study Wing (AC Zone) [ASSET-LIB-3F-AC]"
        setLocation={setLocation}
        priority="HIGH"
        setPriority={setPriority}
        selectedSymptomId="elec-ac-not-cooling"
        onApplySymptom={onApplySymptom}
        selectedFiles={[]}
        handleFileChange={vi.fn()}
        removeFile={vi.fn()}
        error=""
        isSubmitting={false}
        onOpenScanner={vi.fn()}
        onSubmit={onSubmit}
        onSwitchToFullForm={vi.fn()}
      />
    );

    expect(screen.getByText('15-Second Quick Report')).toBeInTheDocument();
    expect(screen.getByText('ASSET-LIB-3F-AC')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Flickering light/i }));
    expect(onApplySymptom).toHaveBeenCalledWith(
      expect.objectContaining({ label: 'Flickering light' })
    );

    fireEvent.click(screen.getByRole('button', { name: /Submit Report Now/i }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });
});
