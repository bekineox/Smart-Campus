export interface QuickReplyTemplate {
  id: string;
  label: string;
  message: string;
  isInternal: boolean;
}

export const PUBLIC_QUICK_REPLIES: QuickReplyTemplate[] = [
  {
    id: 'pub-en-route',
    label: 'Technician en route',
    message: 'A technician is currently en route to inspect this issue.',
    isInternal: false,
  },
  {
    id: 'pub-on-site',
    label: 'On-site inspecting',
    message: 'Our maintenance technician is on-site inspecting the reported fault.',
    isInternal: false,
  },
  {
    id: 'pub-parts-ordered',
    label: 'Parts ordered — scheduled',
    message: 'Parts ordered — repair scheduled. We will update once installed.',
    isInternal: false,
  },
  {
    id: 'pub-ready-verify',
    label: 'Fixed — please verify',
    message: 'Repair completed and tested. Please verify everything is working properly.',
    isInternal: false,
  },
];

export const INTERNAL_QUICK_REPLIES: QuickReplyTemplate[] = [
  {
    id: 'int-isolated',
    label: 'Isolated supply',
    message: 'Isolated local power/water supply for safe diagnostics.',
    isInternal: true,
  },
  {
    id: 'int-checked-panel',
    label: 'Checked panel / valve',
    message: 'Checked main breaker panel / shutoff valve; isolating root fault.',
    isInternal: true,
  },
  {
    id: 'int-crew-needed',
    label: 'Need 2nd tech / ladder',
    message: 'Needs second technician or tall ladder access to complete repair.',
    isInternal: true,
  },
  {
    id: 'int-spares-pulled',
    label: 'Spares from store',
    message: 'Pulled replacement parts from maintenance store; installing now.',
    isInternal: true,
  },
];

export const ROOT_CAUSE_PRESETS: string[] = [
  'Worn seal / gasket',
  'Tripped breaker / overload',
  'Loose wiring / connection',
  'Hardware wear / breakage',
  'Clogged line / drain',
];

export interface DiagnosticSummary {
  rootCause: string;
  actionTaken: string;
  partsUsed: string | null;
  safetyTested: boolean;
}

export const DIAGNOSTIC_COMMENT_HEADER = '[Completion Diagnostic]';

export function hasDiagnosticContent(summary?: Partial<DiagnosticSummary> | null): boolean {
  if (!summary) return false;
  return Boolean(
    summary.rootCause?.trim() ||
      summary.actionTaken?.trim() ||
      summary.partsUsed?.trim() ||
      summary.safetyTested
  );
}

export function formatDiagnosticWorkLog(summary: Partial<DiagnosticSummary>): string {
  const lines = [DIAGNOSTIC_COMMENT_HEADER];
  const rootCause = summary.rootCause?.trim();
  const actionTaken = summary.actionTaken?.trim();
  const partsUsed = summary.partsUsed?.trim();

  if (rootCause) {
    lines.push(`• Root Cause: ${rootCause}`);
  }
  if (actionTaken) {
    lines.push(`• Action Taken: ${actionTaken}`);
  }
  if (partsUsed) {
    lines.push(`• Parts Used: ${partsUsed}`);
  }
  lines.push(
    `• Safety Tested: ${summary.safetyTested ? 'Verified ✓' : 'Not recorded'}`
  );

  return lines.join('\n');
}

export function parseDiagnosticWorkLog(content?: string | null): DiagnosticSummary | null {
  if (!content) return null;
  const trimmed = content.trim();
  if (!trimmed.startsWith(DIAGNOSTIC_COMMENT_HEADER)) return null;

  const lines = trimmed.split(/\r?\n/).slice(1);
  let rootCause = '';
  let actionTaken = '';
  let partsUsed: string | null = null;
  let safetyTested = false;

  for (const rawLine of lines) {
    const line = rawLine.replace(/^[•\-\s]+/, '').trim();
    if (line.startsWith('Root Cause:')) {
      rootCause = line.slice('Root Cause:'.length).trim();
    } else if (line.startsWith('Action Taken:')) {
      actionTaken = line.slice('Action Taken:'.length).trim();
    } else if (line.startsWith('Parts Used:')) {
      const val = line.slice('Parts Used:'.length).trim();
      partsUsed = val || null;
    } else if (line.startsWith('Safety Tested:')) {
      safetyTested = line.toLowerCase().includes('verified');
    }
  }

  return {
    rootCause,
    actionTaken,
    partsUsed,
    safetyTested,
  };
}
