import type {
  ApiErrorPayload,
  FieldValidationError,
  HealthResponse,
  StudentRecord,
  StudentSubmitPayload,
} from '../types/student';
import { normalizeRollNumber } from './validation';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api').replace(/\/+$/, '');

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly rollNumber?: string;
  public readonly details?: FieldValidationError[];

  constructor(
    status: number,
    code: string,
    message: string,
    options?: { rollNumber?: string; details?: FieldValidationError[] },
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.rollNumber = options?.rollNumber;
    this.details = options?.details;
  }
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new ApiClientError(
      0,
      'NETWORK_ERROR',
      'Could not reach the backend API server. Verify Express is running on http://localhost:5000.',
    );
  }

  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }

  if (!response.ok) {
    const errBody = (body && typeof body === 'object' ? body : {}) as Partial<ApiErrorPayload>;
    throw new ApiClientError(
      response.status,
      errBody.code || `HTTP_${response.status}`,
      errBody.error || `Request failed with status ${response.status}.`,
      {
        rollNumber: errBody.roll_number,
        details: errBody.details,
      },
    );
  }

  return body as T;
}

export async function fetchHealth(): Promise<HealthResponse> {
  return requestJson<HealthResponse>('/health', { method: 'GET' });
}

export async function createStudent(
  payload: StudentSubmitPayload,
): Promise<{ data: StudentRecord; message: string }> {
  return requestJson<{ data: StudentRecord; message: string }>('/students', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function lookupStudent(rollNumber: string): Promise<{ data: StudentRecord }> {
  const normalized = encodeURIComponent(normalizeRollNumber(rollNumber));
  return requestJson<{ data: StudentRecord }>(`/students/${normalized}`, {
    method: 'GET',
  });
}

export async function updateStudent(
  rollNumber: string,
  payload: Omit<StudentSubmitPayload, 'roll_number'>,
): Promise<{ data: StudentRecord; message: string }> {
  const normalized = encodeURIComponent(normalizeRollNumber(rollNumber));
  return requestJson<{ data: StudentRecord; message: string }>(`/students/${normalized}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}
