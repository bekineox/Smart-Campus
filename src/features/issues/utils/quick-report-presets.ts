import type { QrScanContext } from '@/features/issues/utils/qr-location';
import { humanizeCategoryKey, toCategoryKey } from '@/features/issues/utils/categories';

export type QuickPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface QuickSymptomPreset {
  id: string;
  label: string;
  title: string;
  description: string;
  defaultPriority: QuickPriority;
}

export const QUICK_SYMPTOMS_BY_CATEGORY: Record<string, QuickSymptomPreset[]> = {
  ELECTRICITY: [
    {
      id: 'elec-flickering-light',
      label: 'Flickering light',
      title: 'Flickering or dead lighting fixture',
      description: 'Lights are flickering continuously or burned out and need replacement.',
      defaultPriority: 'MEDIUM',
    },
    {
      id: 'elec-ac-not-cooling',
      label: 'AC not cooling',
      title: 'AC / ventilation not cooling',
      description: 'Cooling unit is blowing warm air or failing to regulate room temperature.',
      defaultPriority: 'HIGH',
    },
    {
      id: 'elec-no-power',
      label: 'Power outage / tripped breaker',
      title: 'Power outage in outlets or circuit',
      description: 'Wall outlets or lighting circuits have lost power and may have tripped.',
      defaultPriority: 'HIGH',
    },
    {
      id: 'elec-unsafe-outlet',
      label: 'Sparking / loose outlet',
      title: 'Loose or unsafe electrical outlet',
      description: 'Electrical socket is loose, warm, or sparking when used.',
      defaultPriority: 'CRITICAL',
    },
  ],
  WATER: [
    {
      id: 'water-leaking-faucet',
      label: 'Leaking faucet',
      title: 'Leaking faucet or pipe fitting',
      description: 'Water fixture is dripping continuously or leaking around the base.',
      defaultPriority: 'MEDIUM',
    },
    {
      id: 'water-no-pressure',
      label: 'No water pressure',
      title: 'No running water / low water pressure',
      description: 'Sinks, showers, or toilets currently have little to no water flow.',
      defaultPriority: 'HIGH',
    },
    {
      id: 'water-clogged-drain',
      label: 'Clogged drain',
      title: 'Blocked drain or slow-draining sink',
      description: 'Drain is backed up and water is pooling instead of clearing.',
      defaultPriority: 'HIGH',
    },
    {
      id: 'water-pipe-burst',
      label: 'Pipe leak / wet floor',
      title: 'Active water leak pooling on floor',
      description: 'Water is leaking onto the floor and needs urgent shutoff/repair.',
      defaultPriority: 'CRITICAL',
    },
  ],
  CLASSROOM: [
    {
      id: 'cls-projector',
      label: 'Projector not working',
      title: 'Classroom projector / display no signal',
      description: 'Projector fails to power on or cannot detect laptop HDMI/wireless input.',
      defaultPriority: 'HIGH',
    },
    {
      id: 'cls-ac-not-cooling',
      label: 'AC not cooling',
      title: 'Classroom AC / airflow not cooling',
      description: 'Room HVAC is unresponsive or not maintaining comfortable temperature.',
      defaultPriority: 'MEDIUM',
    },
    {
      id: 'cls-flickering-light',
      label: 'Flickering light',
      title: 'Flickering or out classroom light',
      description: 'Overhead classroom lighting fixture needs bulb or ballast replacement.',
      defaultPriority: 'MEDIUM',
    },
    {
      id: 'cls-furniture',
      label: 'Broken desk / chair',
      title: 'Damaged classroom desk or seating',
      description: 'Student desk, chair, or lecture podium fixture is broken.',
      defaultPriority: 'LOW',
    },
  ],
  DORMITORY: [
    {
      id: 'dorm-broken-lock',
      label: 'Broken lock',
      title: 'Broken door lock or latch',
      description: 'Door lock or handle fails to catch or secure properly.',
      defaultPriority: 'HIGH',
    },
    {
      id: 'dorm-flickering-light',
      label: 'Flickering light',
      title: 'Flickering or out corridor/room light',
      description: 'Dormitory lighting fixture is flickering or burned out.',
      defaultPriority: 'MEDIUM',
    },
    {
      id: 'dorm-leaking-faucet',
      label: 'Leaking faucet',
      title: 'Leaking restroom faucet or shower valve',
      description: 'Shared restroom water tap or pipe fitting is leaking steadily.',
      defaultPriority: 'MEDIUM',
    },
    {
      id: 'dorm-outlet',
      label: 'Dead wall outlet',
      title: 'Non-working wall power outlet',
      description: 'Dormitory electrical socket has no power or loose connection.',
      defaultPriority: 'HIGH',
    },
  ],
  CAFETERIA: [
    {
      id: 'caf-fridge-warm',
      label: 'Cooler not cold',
      title: 'Cold storage / beverage cooler running warm',
      description: 'Refrigerated unit is not maintaining required cold storage temperature.',
      defaultPriority: 'CRITICAL',
    },
    {
      id: 'caf-exhaust-hood',
      label: 'Exhaust hood fault',
      title: 'Kitchen exhaust hood fan fault',
      description: 'Ventilation hood is unusually noisy or not extracting heat/smoke.',
      defaultPriority: 'HIGH',
    },
    {
      id: 'caf-leak-drain',
      label: 'Sink leak / floor hazard',
      title: 'Cafeteria floor drain backup or sink leak',
      description: 'Standing water near dishwashing or serving line creates a slip hazard.',
      defaultPriority: 'HIGH',
    },
    {
      id: 'caf-seating',
      label: 'Damaged table / bench',
      title: 'Broken dining table or bench',
      description: 'Cafeteria seating mount or tabletop is loose or damaged.',
      defaultPriority: 'LOW',
    },
  ],
  ENVIRONMENT: [
    {
      id: 'env-streetlight',
      label: 'Streetlight out',
      title: 'Outdoor walkway streetlight out',
      description: 'Pathway light pole is unlit, leaving pedestrian walkway dark at night.',
      defaultPriority: 'HIGH',
    },
    {
      id: 'env-overflow-bin',
      label: 'Overflowing bin',
      title: 'Overflowing outdoor waste/recycling bin',
      description: 'Collection station is full and needs emptying.',
      defaultPriority: 'MEDIUM',
    },
    {
      id: 'env-path-blocked',
      label: 'Blocked walkway',
      title: 'Walkway obstruction or fallen branch',
      description: 'Debris or broken paving is blocking accessible pedestrian movement.',
      defaultPriority: 'HIGH',
    },
    {
      id: 'env-bench',
      label: 'Broken bench / railing',
      title: 'Damaged outdoor bench or handrail',
      description: 'Campus grounds railing or seating fixture is loose or splintered.',
      defaultPriority: 'MEDIUM',
    },
  ],
  SECURITY: [
    {
      id: 'sec-broken-lock',
      label: 'Broken lock / card reader',
      title: 'Faulty access control reader or door lock',
      description: 'Badge reader or gate latch is unresponsive or failing to lock.',
      defaultPriority: 'CRITICAL',
    },
    {
      id: 'sec-door-unlatched',
      label: 'Door fails to close',
      title: 'Exterior door closer not latching',
      description: 'Entry door remains propped or fails to close securely behind users.',
      defaultPriority: 'HIGH',
    },
    {
      id: 'sec-camera-light',
      label: 'Security light / camera off',
      title: 'Security floodlight or camera offline',
      description: 'Perimeter lighting or camera unit appears powered down.',
      defaultPriority: 'HIGH',
    },
    {
      id: 'sec-callbox',
      label: 'Emergency call box fault',
      title: 'Campus emergency intercom fault',
      description: 'Emergency call station light or button is not functioning.',
      defaultPriority: 'CRITICAL',
    },
  ],
};

export function getQuickSymptomsForCategory(category: string): QuickSymptomPreset[] {
  const key = toCategoryKey(category);
  if (QUICK_SYMPTOMS_BY_CATEGORY[key]) {
    return QUICK_SYMPTOMS_BY_CATEGORY[key];
  }
  const label = humanizeCategoryKey(key);
  return [
    {
      id: `${key.toLowerCase()}-equipment-fault`,
      label: `${label} equipment fault`,
      title: `${label} equipment or fixture not working`,
      description: `An essential ${label.toLowerCase()} unit or fixture is malfunctioning and requires inspection.`,
      defaultPriority: 'HIGH',
    },
    {
      id: `${key.toLowerCase()}-safety-hazard`,
      label: 'Safety / access hazard',
      title: `${label} safety or access issue`,
      description: `A safety hazard, blocked access, or urgent condition was observed in the ${label.toLowerCase()} area.`,
      defaultPriority: 'CRITICAL',
    },
    {
      id: `${key.toLowerCase()}-power-climate`,
      label: 'Power / ventilation issue',
      title: `${label} power or ventilation fault`,
      description: `Power outlets, lighting, or airflow/temperature controls in ${label.toLowerCase()} need servicing.`,
      defaultPriority: 'MEDIUM',
    },
    {
      id: `${key.toLowerCase()}-maintenance`,
      label: 'General repair needed',
      title: `${label} maintenance & repair request`,
      description: `Damage or routine facility repair is needed in the ${label.toLowerCase()} area.`,
      defaultPriority: 'MEDIUM',
    },
  ];
}

export function buildQuickSymptomDraft(
  symptom: QuickSymptomPreset,
  qrContext?: Pick<QrScanContext, 'building' | 'room' | 'assetId' | 'assetLabel' | 'location'> | null
): {
  title: string;
  description: string;
  priority: QuickPriority;
} {
  const place = qrContext?.building || qrContext?.location || '';
  const suffix = place ? ` — ${place}` : '';
  const title = `${symptom.title}${suffix}`.slice(0, 100);

  const assetDetail =
    qrContext?.assetLabel || qrContext?.assetId
      ? ` Scanned asset: ${[qrContext.assetLabel, qrContext.assetId ? `[${qrContext.assetId}]` : '']
          .filter(Boolean)
          .join(' ')}.`
      : '';

  return {
    title,
    description: `${symptom.description}${assetDetail}`.trim(),
    priority: symptom.defaultPriority,
  };
}
