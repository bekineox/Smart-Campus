export const CATEGORIES = [
  { value: 'DORMITORY', label: '🏠 Dormitory' },
  { value: 'WATER', label: '💧 Water' },
  { value: 'ELECTRICITY', label: '⚡ Electricity' },
  { value: 'CLASSROOM', label: '📚 Classroom' },
  { value: 'CAFETERIA', label: '🍽️ Cafeteria' },
  { value: 'ENVIRONMENT', label: '🌿 Environment' },
  { value: 'SECURITY', label: '🔒 Security' },
];

export const PRIORITIES = [
  { value: 'LOW', label: 'Low' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HIGH', label: 'High' },
  { value: 'CRITICAL', label: 'Critical' },
];

export interface UploadedFile {
  file: File;
  previewUrl: string;
  type: 'image' | 'video';
}

export type DuplicateCandidate = {
  id: string;
  title: string;
  status: string;
  location: string;
  duplicateScore: number;
  duplicateReasons?: string[];
  distanceMeters?: number | null;
};
