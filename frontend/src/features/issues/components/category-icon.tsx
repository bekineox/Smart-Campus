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
    bg: 'bg-[#DAF1DE] dark:bg-emerald-500/15',
    color: 'text-[#163832] dark:text-emerald-300',
    label: 'Dormitory',
  },
  WATER: {
    icon: Droplets,
    bg: 'bg-[#CFF5EA] dark:bg-teal-500/15',
    color: 'text-[#0F6B5B] dark:text-[#7FE0C7]',
    label: 'Water',
  },
  ELECTRICITY: {
    icon: Zap,
    bg: 'bg-[#FEF6E6] dark:bg-amber-500/15',
    color: 'text-[#B45309] dark:text-amber-400',
    label: 'Electricity',
  },
  CLASSROOM: {
    icon: BookOpen,
    bg: 'bg-[#F3EEFF] dark:bg-violet-500/15',
    color: 'text-[#7C3AED] dark:text-violet-400',
    label: 'Classroom',
  },
  CAFETERIA: {
    icon: Utensils,
    bg: 'bg-[#FFEDD5] dark:bg-orange-500/15',
    color: 'text-[#C2410C] dark:text-orange-400',
    label: 'Cafeteria',
  },
  ENVIRONMENT: {
    icon: Trees,
    bg: 'bg-[#EAFBF0] dark:bg-emerald-500/15',
    color: 'text-[#16A34A] dark:text-emerald-400',
    label: 'Environment',
  },
  SECURITY: {
    icon: ShieldCheck,
    bg: 'bg-[#FFEBEF] dark:bg-rose-500/15',
    color: 'text-[#E11D48] dark:text-rose-400',
    label: 'Security',
  },
  LAB: {
    icon: FlaskConical,
    bg: 'bg-[#F3EEFF] dark:bg-violet-500/15',
    color: 'text-[#7C3AED] dark:text-violet-400',
    label: 'Lab',
  },
};

const FALLBACK_VISUAL: CategoryVisual = {
  icon: ClipboardList,
  bg: 'bg-secondary',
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
      bg: 'bg-[#E0F2FE] dark:bg-sky-500/15',
      color: 'text-[#0369A1] dark:text-sky-300',
      label,
    };
  }
  if (/(HVAC|AIR|COOL|HEAT|VENT)/.test(key)) {
    return {
      icon: Wind,
      bg: 'bg-[#CFF5EA] dark:bg-teal-500/15',
      color: 'text-[#0F6B5B] dark:text-[#7FE0C7]',
      label,
    };
  }
  if (/(TRANSPORT|SHUTTLE|BUS|FLEET|PARKING)/.test(key)) {
    return {
      icon: Bus,
      bg: 'bg-[#FEF6E6] dark:bg-amber-500/15',
      color: 'text-[#B45309] dark:text-amber-400',
      label,
    };
  }
  if (/(CLEAN|CUSTOD|JANITOR|HOUSEKEEP)/.test(key)) {
    return {
      icon: Sparkles,
      bg: 'bg-[#DAF1DE] dark:bg-emerald-500/15',
      color: 'text-[#0F3D36] dark:text-emerald-300',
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
      ? 'h-8 w-8 rounded-lg'
      : size === 'lg'
        ? 'h-11 w-11 rounded-lg'
        : 'h-10 w-10 rounded-lg';

  const iconSizeClass =
    size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-5 w-5' : 'h-[18px] w-[18px]';

  return (
    <div
      className={cn('flex shrink-0 items-center justify-center', visual.bg, sizeClass, className)}
      aria-hidden="true"
    >
      <Icon className={cn(iconSizeClass, visual.color)} />
    </div>
  );
}
