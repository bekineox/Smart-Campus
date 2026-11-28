export interface CoreCategoryMeta {
  value: string;
  defaultLabel: string;
  emoji: string;
  prefix: string;
  aliases: string[];
  routingLabel: string;
  analyticsLabel: string;
}

export interface IssueCategoryOption {
  value: string;
  label: string;
  emoji: string;
  prefix: string;
  departmentId: string | null;
  departmentName: string | null;
  isOperational: boolean;
  isCore: boolean;
  isReportable: boolean;
}

export const CORE_CATEGORIES: CoreCategoryMeta[] = [
  {
    value: 'DORMITORY',
    defaultLabel: 'Dormitory',
    emoji: '🏠',
    prefix: 'DRM',
    aliases: ['Dormitory', 'Housing', 'Dorm Maintenance'],
    routingLabel: 'Dormitory & Housing',
    analyticsLabel: 'Dormitory',
  },
  {
    value: 'WATER',
    defaultLabel: 'Water',
    emoji: '💧',
    prefix: 'WTR',
    aliases: ['Water', 'Plumbing'],
    routingLabel: 'Water & Plumbing',
    analyticsLabel: 'Water & Plumbing',
  },
  {
    value: 'ELECTRICITY',
    defaultLabel: 'Electricity',
    emoji: '⚡',
    prefix: 'ELE',
    aliases: ['Electricity', 'Electrical'],
    routingLabel: 'Electricity & Power',
    analyticsLabel: 'Electricity',
  },
  {
    value: 'CLASSROOM',
    defaultLabel: 'Classroom',
    emoji: '📚',
    prefix: 'CLS',
    aliases: ['Classroom', 'Facilities', 'Maintenance'],
    routingLabel: 'Classroom & AV',
    analyticsLabel: 'Classroom',
  },
  {
    value: 'CAFETERIA',
    defaultLabel: 'Cafeteria',
    emoji: '🍽️',
    prefix: 'CAF',
    aliases: ['Cafeteria', 'Dining'],
    routingLabel: 'Cafeteria & Dining',
    analyticsLabel: 'Cafeteria',
  },
  {
    value: 'ENVIRONMENT',
    defaultLabel: 'Environment',
    emoji: '🌿',
    prefix: 'ENV',
    aliases: ['Environment', 'Landscaping', 'Cleaning'],
    routingLabel: 'Environment & Grounds',
    analyticsLabel: 'Environment & Grounds',
  },
  {
    value: 'SECURITY',
    defaultLabel: 'Security',
    emoji: '🔒',
    prefix: 'SEC',
    aliases: ['Security', 'Campus Safety'],
    routingLabel: 'Campus Security',
    analyticsLabel: 'Campus Security',
  },
];

export const CORE_CATEGORY_KEYS = CORE_CATEGORIES.map((c) => c.value);

const CORE_META_BY_KEY = new Map<string, CoreCategoryMeta>(
  CORE_CATEGORIES.map((c) => [c.value, c])
);

/**
 * Normalizes any department name or category input into a canonical uppercase SNAKE_CASE key.
 * Example: "Lab" -> "LAB", "IT Support" -> "IT_SUPPORT".
 */
export function toCategoryKey(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

export function isCoreCategory(category?: string | null): boolean {
  if (!category) return false;
  return CORE_META_BY_KEY.has(toCategoryKey(category));
}

export function getCoreCategoryMeta(category?: string | null): CoreCategoryMeta | undefined {
  if (!category) return undefined;
  return CORE_META_BY_KEY.get(toCategoryKey(category));
}

export function findCoreCategoryForDepartmentName(deptName: string): string | null {
  const clean = deptName.trim().toLowerCase();
  if (!clean) return null;
  for (const meta of CORE_CATEGORIES) {
    if (meta.value.toLowerCase() === clean || meta.aliases.some((a) => a.toLowerCase() === clean)) {
      return meta.value;
    }
  }
  return null;
}

const UPPERCASE_ACRONYMS = new Set(['IT', 'AV', 'AC', 'HVAC', 'HR', 'ID', 'QR', 'VIP']);

export function humanizeCategoryKey(category: string): string {
  const clean = toCategoryKey(category);
  if (!clean) return 'Facility';
  return clean
    .split('_')
    .filter(Boolean)
    .map((word) => {
      if (UPPERCASE_ACRONYMS.has(word)) return word;
      return word.charAt(0) + word.slice(1).toLowerCase();
    })
    .join(' ');
}

export function formatCategoryLabel(
  category?: string | null,
  dynamicCategories?: IssueCategoryOption[]
): string {
  if (!category) return 'Facility';
  const normalized = toCategoryKey(category);
  const dynamicMatch = dynamicCategories?.find((c) => c.value === normalized);
  if (dynamicMatch?.label) return dynamicMatch.label;

  const core = CORE_META_BY_KEY.get(normalized);
  if (core) return core.defaultLabel;

  return humanizeCategoryKey(normalized);
}

export function getCategoryEmoji(category?: string | null): string {
  if (!category) return '🛠️';
  const key = toCategoryKey(category);
  const core = CORE_META_BY_KEY.get(key);
  if (core) return core.emoji;

  if (/(^|_)(IT|TECH|NET|WIFI|COMPUTER|AV)($|_)/.test(key)) return '💻';
  if (/(LAB|CHEM|BIO|PHYS)/.test(key)) return '🔬';
  if (/(HVAC|AIR|COOL|HEAT|VENT)/.test(key)) return '❄️';
  if (/(TRANSPORT|SHUTTLE|BUS|FLEET|PARKING)/.test(key)) return '🚌';
  if (/(CLEAN|CUSTOD|JANITOR|HOUSEKEEP)/.test(key)) return '🧹';
  if (/(PLUMB|DRAIN|PIPE)/.test(key)) return '💧';
  return '🛠️';
}

export function getCategoryTicketPrefix(category?: string | null): string {
  if (!category) return 'ISS';
  const normalized = toCategoryKey(category);
  const core = CORE_META_BY_KEY.get(normalized);
  if (core) return core.prefix;

  const alphaOnly = normalized.replace(/[^A-Z0-9]/g, '');
  return alphaOnly.slice(0, 3).padEnd(3, 'X') || 'ISS';
}

export function buildFallbackCategoryOptions(): IssueCategoryOption[] {
  return CORE_CATEGORIES.map((meta) => ({
    value: meta.value,
    label: meta.defaultLabel,
    emoji: meta.emoji,
    prefix: meta.prefix,
    departmentId: null,
    departmentName: meta.defaultLabel,
    isOperational: true,
    isCore: true,
    isReportable: true,
  }));
}

const CHANNEL_NAME = 'smart-campus-categories';
const WINDOW_EVENT_NAME = 'smart-campus:categories-updated';
const STORAGE_KEY = 'smart-campus:categories-updated-at';

/**
 * Broadcasts department/category mutations across tabs and active React hooks
 * so student report forms and filters stay globally synchronized.
 */
export function broadcastCategoriesUpdated(): void {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(new CustomEvent(WINDOW_EVENT_NAME));
  } catch {
    // ignore
  }
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(CHANNEL_NAME);
      ch.postMessage({ type: 'updated', at: Date.now() });
      ch.close();
    }
  } catch {
    // ignore
  }
  try {
    window.localStorage?.setItem(STORAGE_KEY, String(Date.now()));
  } catch {
    // ignore
  }
}

export function subscribeCategoriesUpdated(onUpdate: () => void): () => void {
  if (typeof window === 'undefined') return () => {};

  const handleWindowEvent = () => onUpdate();
  const handleStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) onUpdate();
  };

  window.addEventListener(WINDOW_EVENT_NAME, handleWindowEvent);
  window.addEventListener('storage', handleStorage);

  let channel: BroadcastChannel | null = null;
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel(CHANNEL_NAME);
      channel.onmessage = () => onUpdate();
    }
  } catch {
    channel = null;
  }

  return () => {
    window.removeEventListener(WINDOW_EVENT_NAME, handleWindowEvent);
    window.removeEventListener('storage', handleStorage);
    try {
      channel?.close();
    } catch {
      // ignore
    }
  };
}
