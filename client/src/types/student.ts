export type PortalMode = 'submit' | 'lookup';

export const DEPARTMENTS = [
  'Computer Engineering',
  'Electronics',
  'Mechanical',
  'Civil',
  'Information Technology',
  'Electrical',
] as const;

export const SEMESTERS = [1, 2, 3, 4, 5, 6] as const;

export interface StudentRecord {
  id: string;
  roll_number: string;
  full_name: string;
  email: string;
  department: string;
  semester: number;
  github_url: string | null;
  portfolio_url: string | null;
  skills: string[];
  bio_note: string | null;
  created_at: string;
  updated_at: string;
}

export interface StudentFormValues {
  roll_number: string;
  full_name: string;
  email: string;
  department: string;
  semester: number;
  github_url: string;
  portfolio_url: string;
  skills_input: string;
  bio_note: string;
}

export interface StudentSubmitPayload {
  roll_number: string;
  full_name: string;
  email: string;
  department: string;
  semester: number;
  github_url: string | null;
  portfolio_url: string | null;
  skills: string[];
  bio_note: string | null;
}

export interface FieldValidationError {
  field: string;
  message: string;
}

export interface ApiErrorPayload {
  error: string;
  code: string;
  roll_number?: string;
  details?: FieldValidationError[];
}

export interface HealthResponse {
  status: string;
  service: string;
  timestamp: string;
  database: {
    configured: boolean;
    status: 'connected' | 'not_configured' | 'unreachable';
  };
}
