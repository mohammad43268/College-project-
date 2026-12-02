import { z } from 'zod';

const ROLL_NUMBER_REGEX = /^[A-Z0-9_-]{3,32}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeRollNumber(value: string): string {
  return value.trim().toUpperCase();
}

export const rollNumberSchema = z
  .string({ required_error: 'Roll number is required.' })
  .transform(normalizeRollNumber)
  .refine((val) => ROLL_NUMBER_REGEX.test(val), {
    message:
      'Roll number must be 3 to 32 characters using uppercase letters, digits, hyphens, or underscores (e.g., 24DCE042).',
  });

const optionalUrlSchema = z
  .union([z.string(), z.null(), z.undefined()])
  .transform((val) => {
    if (typeof val !== 'string') return null;
    const trimmed = val.trim();
    return trimmed.length === 0 ? null : trimmed;
  })
  .refine(
    (val) => {
      if (val === null) return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
      } catch {
        return false;
      }
    },
    {
      message: 'URL must start with http:// or https:// and be well-formed.',
    },
  );

function normalizeSkillsList(raw: string | string[] | null | undefined): string[] {
  if (!raw) return [];
  const items = Array.isArray(raw) ? raw : raw.split(',');
  const seen = new Set<string>();
  const normalized: string[] = [];

  for (const item of items) {
    const clean = item.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    normalized.push(clean);
  }
  return normalized;
}

const skillsSchema = z
  .union([z.array(z.string()), z.string(), z.null(), z.undefined()])
  .transform(normalizeSkillsList)
  .refine((arr) => arr.length <= 25, {
    message: 'You can list at most 25 skill tags.',
  })
  .refine((arr) => arr.every((tag) => tag.length <= 40), {
    message: 'Each skill tag must be 40 characters or fewer.',
  });

const bioNoteSchema = z
  .union([z.string(), z.null(), z.undefined()])
  .transform((val) => {
    if (typeof val !== 'string') return null;
    const trimmed = val.trim();
    return trimmed.length === 0 ? null : trimmed;
  })
  .refine((val) => val === null || val.length <= 1000, {
    message: 'Bio note must be 1000 characters or fewer.',
  });

const editableFieldsShape = {
  full_name: z
    .string({ required_error: 'Full name is required.' })
    .transform((val) => val.trim())
    .refine((val) => val.length >= 2 && val.length <= 120, {
      message: 'Full name must be between 2 and 120 characters.',
    }),
  email: z
    .string({ required_error: 'Email address is required.' })
    .transform((val) => val.trim().toLowerCase())
    .refine((val) => val.length <= 160 && EMAIL_REGEX.test(val), {
      message: 'Enter a valid email address.',
    }),
  department: z
    .string({ required_error: 'Department is required.' })
    .transform((val) => val.trim())
    .refine((val) => val.length >= 2 && val.length <= 80, {
      message: 'Department must be between 2 and 80 characters.',
    }),
  semester: z.coerce
    .number({
      required_error: 'Semester is required.',
      invalid_type_error: 'Semester must be a number between 1 and 6.',
    })
    .int('Semester must be a whole number.')
    .min(1, 'Semester must be between 1 and 6.')
    .max(6, 'Semester must be between 1 and 6.'),
  github_url: optionalUrlSchema,
  portfolio_url: optionalUrlSchema,
  skills: skillsSchema,
  bio_note: bioNoteSchema,
};

export const createStudentSchema = z.object({
  roll_number: rollNumberSchema,
  ...editableFieldsShape,
});

export const updateStudentSchema = z.object({
  roll_number: z.string().optional(),
  ...editableFieldsShape,
});

export type CreateStudentInput = z.infer<typeof createStudentSchema>;
export type UpdateStudentInput = z.infer<typeof updateStudentSchema>;
