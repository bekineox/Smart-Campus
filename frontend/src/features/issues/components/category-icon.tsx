import {
  BookOpen,
  Bus,
  ClipboardList,
  Droplets,
  FlaskConical,
  Home,
  ShieldCheck,
  Sparkles,
  Trees,
  Utensils,
  Wifi,
  Wind,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatCategoryLabel, toCategoryKey } from '@/features/issues/utils/categories';

export type CategoryVisual = {
  icon: LucideIcon;
  bg: string;
  color: string;
  label: string;
};

const CATEGORY_VISUALS: Record<string, CategoryVisual> = {
  DORMITORY: {
    icon: Home,
    bg: 'border border-emerald-500/20 bg-emerald-500/10',
    color: 'text-emerald-700 dark:text-emerald-300',
    label: 'Dormitory',
  },
  WATER: {
    icon: Droplets,
    bg: 'border border-sky-500/20 bg-sky-500/10',
    color: 'text-sky-700 dark:text-sky-300',
    label: 'Water',
  },
  ELECTRICITY: {
    icon: Zap,
    bg: 'border border-amber-500/20 bg-amber-500/10',
    color: 'text-amber-700 dark:text-amber-300',
    label: 'Electricity',
  },
  CLASSROOM: {
    icon: BookOpen,
    bg: 'border border-indigo-500/20 bg-indigo-500/10',
    color: 'text-indigo-700 dark:text-indigo-300',
    label: 'Classroom',
  },
  CAFETERIA: {
    icon: Utensils,
    bg: 'border border-orange-500/20 bg-orange-500/10',
    color: 'text-orange-700 dark:text-orange-300',
    label: 'Cafeteria',
  },
  ENVIRONMENT: {
    icon: Trees,
    bg: 'border border-emerald-500/20 bg-emerald-500/10',
    color: 'text-emerald-700 dark:text-emerald-300',
    label: 'Environment',
  },
  SECURITY: {
    icon: ShieldCheck,
    bg: 'border border-rose-500/20 bg-rose-500/10',
    color: 'text-rose-700 dark:text-rose-300',
    label: 'Security',
  },
  LAB: {
    icon: FlaskConical,
    bg: 'border border-violet-500/20 bg-violet-500/10',
    color: 'text-violet-700 dark:text-violet-300',
    label: 'Lab',
  },
};

const FALLBACK_VISUAL: CategoryVisual = {
  icon: ClipboardList,
  bg: 'border border-border bg-secondary',
  color: 'text-muted-foreground',
  label: 'Facility',
};

export function getCategoryVisual(category?: string): CategoryVisual {
  const key = category ? toCategoryKey(category) : '';
  const match = key ? CATEGORY_VISUALS[key] : undefined;
  if (match) return match;

  const label = formatCategoryLabel(category);
  if (/(^|_)(IT|TECH|NET|WIFI|COMPUTER|AV)($|_)/.test(key)) {
    return {
      icon: Wifi,
      bg: 'border border-blue-500/20 bg-blue-500/10',
      color: 'text-blue-700 dark:text-blue-300',
      label,
    };
  }
  if (/(HVAC|AIR|COOL|HEAT|VENT)/.test(key)) {
    return {
      icon: Wind,
      bg: 'border border-sky-500/20 bg-sky-500/10',
      color: 'text-sky-700 dark:text-sky-300',
      label,
    };
  }
  if (/(TRANSPORT|SHUTTLE|BUS|FLEET|PARKING)/.test(key)) {
    return {
      icon: Bus,
      bg: 'border border-amber-500/20 bg-amber-500/10',
      color: 'text-amber-700 dark:text-amber-300',
      label,
    };
  }
  if (/(CLEAN|CUSTOD|JANITOR|HOUSEKEEP)/.test(key)) {
    return {
      icon: Sparkles,
      bg: 'border border-emerald-500/20 bg-emerald-500/10',
      color: 'text-emerald-700 dark:text-emerald-300',
      label,
    };
  }

  return {
    ...FALLBACK_VISUAL,
    label,
  };
}

export function CategoryIconBadge({
  category,
  size = 'md',
  className,
}: {
  category?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const visual = getCategoryVisual(category);
  const Icon = visual.icon;

  const sizeClass =
    size === 'sm'
      ? 'h-8 w-8 rounded-md'
      : size === 'lg'
        ? 'h-10 w-10 rounded-lg'
        : 'h-9 w-9 rounded-md';

  const iconSizeClass =
    size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-5 w-5' : 'h-4 w-4';

  return (
    <div
      className={cn('flex shrink-0 items-center justify-center', visual.bg, sizeClass, className)}
      aria-hidden="true"
    >
      <Icon className={cn(iconSizeClass, visual.color)} />
    </div>
  );
}
