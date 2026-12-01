import type { Database } from './database.js';

export type StudentRecord = Database['public']['Tables']['students']['Row'];
export type StudentInsert = Database['public']['Tables']['students']['Insert'];
export type StudentUpdate = Database['public']['Tables']['students']['Update'];

export interface FieldValidationError {
  field: string;
  message: string;
}

export interface ApiErrorBody {
  error: string;
  code: string;
  roll_number?: string;
  details?: FieldValidationError[];
}
