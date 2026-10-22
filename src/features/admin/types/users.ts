export type User = {
  id: string;
  name: string;
  email: string;
  role: 'STUDENT' | 'STAFF' | 'ADMIN';
  departmentId?: string | null;
  department?: { name: string } | null;
  isManager: boolean;
  createdAt: string;
};

export type Department = {
  id: string;
  name: string;
  isOperational: boolean;
};
