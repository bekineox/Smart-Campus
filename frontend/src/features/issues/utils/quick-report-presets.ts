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
  LAB: [
    {
      id: 'lab-fume-hood',
      label: 'Fume hood / ventilation',
      title: 'Lab fume hood or exhaust alarm',
      description: 'Laboratory ventilation airflow or fume hood sash alarm requires urgent inspection.',
      defaultPriority: 'CRITICAL',
    },
    {
      id: 'lab-bench-power',
      label: 'Bench power / gas valve',
      title: 'Lab workstation power or utility fault',
      description: 'Benchtop outlet, circuit breaker, or water/gas valve is unresponsive.',
      defaultPriority: 'HIGH',
    },
    {
      id: 'lab-equipment',
      label: 'Lab instrument error',
      title: 'Shared lab equipment malfunction',
      description: 'Laboratory instrument or calibration unit is showing a fault or failing to start.',
      defaultPriority: 'HIGH',
    },
    {
      id: 'lab-safety-shower',
      label: 'Eyewash / safety fixture',
      title: 'Lab safety station or spill kit check',
      description: 'Eyewash station, safety shower, or hazard containment fixture needs servicing.',
      defaultPriority: 'CRITICAL',
    },
  ],
};

function getDomainSymptomsForKey(key: string): QuickSymptomPreset[] | null {
  if (/(^|_)(IT|TECH|NETWORK|WIFI|INTERNET|COMPUT|SOFTWARE|AV|MEDIA|HELPDESK)($|_)/.test(key)) {
    return [
      {
        id: `${key.toLowerCase()}-wifi-down`,
        label: 'Wi-Fi / network down',
        title: 'Campus Wi-Fi or network outage',
        description: 'Unable to connect to campus wireless or wired Ethernet in this room.',
        defaultPriority: 'HIGH',
      },
      {
        id: `${key.toLowerCase()}-av-projector`,
        label: 'Projector / screen no signal',
        title: 'Classroom display or AV link unresponsive',
        description: 'HDMI, wireless casting, or projector output fails to display.',
        defaultPriority: 'HIGH',
      },
      {
        id: `${key.toLowerCase()}-ethernet-port`,
        label: 'Dead wall jack / switch',
        title: 'Inactive Ethernet port or lab terminal',
        description: 'Workstation jack or wall network port has no link indicator.',
        defaultPriority: 'MEDIUM',
      },
      {
        id: `${key.toLowerCase()}-printer-login`,
        label: 'Lab terminal / printer fault',
        title: 'Shared computer or print station error',
        description: 'Shared campus terminal or print kiosk is offline or stuck.',
        defaultPriority: 'MEDIUM',
      },
    ];
  }

  if (/(HVAC|AIR|COOL|HEAT|THERM|VENT)/.test(key)) {
    return [
      {
        id: `${key.toLowerCase()}-no-cool`,
        label: 'AC not cooling',
        title: 'Air conditioning unit blowing warm air',
        description: 'Room climate control fails to cool despite active power.',
        defaultPriority: 'HIGH',
      },
      {
        id: `${key.toLowerCase()}-no-heat`,
        label: 'No heating / cold room',
        title: 'Heating or ventilation unit unresponsive',
        description: 'Heater or thermostat is not responding in this zone.',
        defaultPriority: 'HIGH',
      },
      {
        id: `${key.toLowerCase()}-noise-leak`,
        label: 'Loud fan / condensate drip',
        title: 'HVAC rattle or ceiling vent water drip',
        description: 'Air handler is unusually noisy or dripping condensation.',
        defaultPriority: 'MEDIUM',
      },
    ];
  }

  if (/(CLEAN|CUSTOD|JANITOR|HOUSEKEEP|SANITATION)/.test(key)) {
    return [
      {
        id: `${key.toLowerCase()}-spill`,
        label: 'Spill / slip hazard',
        title: 'Floor spill or sanitation cleanup needed',
        description: 'Wet floor or spill requires prompt custodial cleanup.',
        defaultPriority: 'HIGH',
      },
      {
        id: `${key.toLowerCase()}-restroom`,
        label: 'Restroom restock / clean',
        title: 'Restroom cleaning or supply restock needed',
        description: 'Restroom stalls or soap/paper dispensers need servicing.',
        defaultPriority: 'MEDIUM',
      },
      {
        id: `${key.toLowerCase()}-waste`,
        label: 'Overflowing trash bin',
        title: 'Overflowing waste or recycling station',
        description: 'Waste bins in hallway or study zone are full.',
        defaultPriority: 'LOW',
      },
    ];
  }

  if (/(TRANSPORT|SHUTTLE|BUS|FLEET|PARKING)/.test(key)) {
    return [
      {
        id: `${key.toLowerCase()}-gate-arm`,
        label: 'Parking gate / barrier fault',
        title: 'Parking access barrier or card reader stuck',
        description: 'Entry barrier arm or pass reader is not opening properly.',
        defaultPriority: 'HIGH',
      },
      {
        id: `${key.toLowerCase()}-shuttle-stop`,
        label: 'Shuttle stop / sign damage',
        title: 'Shuttle shelter lighting or signage fault',
        description: 'Campus transit stop fixture or display sign needs repair.',
        defaultPriority: 'MEDIUM',
      },
      {
        id: `${key.toLowerCase()}-surface-hazard`,
        label: 'Pothole / curb damage',
        title: 'Roadway surface or crosswalk hazard',
        description: 'Damaged pavement or obscured lane marking near campus lot.',
        defaultPriority: 'HIGH',
      },
    ];
  }

  if (/(PLUMB|PIPE|DRAIN)/.test(key)) {
    return QUICK_SYMPTOMS_BY_CATEGORY.WATER;
  }

  return null;
}

export function getQuickSymptomsForCategory(category: string): QuickSymptomPreset[] {
  const key = toCategoryKey(category);
  if (QUICK_SYMPTOMS_BY_CATEGORY[key]) {
    return QUICK_SYMPTOMS_BY_CATEGORY[key];
  }
  const domainMatch = getDomainSymptomsForKey(key);
  if (domainMatch) {
    return domainMatch;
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
