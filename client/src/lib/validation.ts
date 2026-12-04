import type { FieldValidationError, StudentFormValues, StudentRecord, StudentSubmitPayload } from '../types/student';

const ROLL_NUMBER_REGEX = /^[A-Z0-9_-]{3,32}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeRollNumber(value: string): string {
  return value.trim().toUpperCase();
}

export function parseSkillsInput(raw: string): string[] {
  const seen = new Set<string>();
  const tags: string[] = [];

  for (const part of raw.split(',')) {
    const clean = part.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    tags.push(clean);
  }
  return tags;
}

export function validateRollNumber(value: string): string | null {
  const normalized = normalizeRollNumber(value);
  if (!normalized) {
    return 'Roll number is required.';
  }
  if (!ROLL_NUMBER_REGEX.test(normalized)) {
    return 'Use 3 to 32 characters (letters, digits, hyphens, or underscores), e.g. 24DCE042.';
  }
  return null;
}

function isValidHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

export function validateStudentForm(
  values: StudentFormValues,
  options: { requireRollNumber: boolean },
): Record<string, string> {
  const errors: Record<string, string> = {};

  if (options.requireRollNumber) {
    const rollErr = validateRollNumber(values.roll_number);
    if (rollErr) {
      errors.roll_number = rollErr;
    }
  }

  const fullName = values.full_name.trim();
  if (fullName.length < 2 || fullName.length > 120) {
    errors.full_name = 'Full name must be between 2 and 120 characters.';
  }

  const email = values.email.trim().toLowerCase();
  if (!email || email.length > 160 || !EMAIL_REGEX.test(email)) {
    errors.email = 'Enter a valid academic or personal email address.';
  }

  const department = values.department.trim();
  if (department.length < 2 || department.length > 80) {
    errors.department = 'Select a department.';
  }

  if (!Number.isInteger(values.semester) || values.semester < 1 || values.semester > 6) {
    errors.semester = 'Semester must be between 1 and 6.';
  }

  const github = values.github_url.trim();
  if (github && !isValidHttpUrl(github)) {
    errors.github_url = 'GitHub URL must start with http:// or https://.';
  }

  const portfolio = values.portfolio_url.trim();
  if (portfolio && !isValidHttpUrl(portfolio)) {
    errors.portfolio_url = 'Portfolio URL must start with http:// or https://.';
  }

  const skills = parseSkillsInput(values.skills_input);
  if (skills.length > 25) {
    errors.skills = 'Enter at most 25 skill tags.';
  } else if (skills.some((tag) => tag.length > 40)) {
    errors.skills = 'Each skill tag must be 40 characters or fewer.';
  }

  if (values.bio_note.trim().length > 1000) {
    errors.bio_note = 'Academic/project note must be 1000 characters or fewer.';
  }

  return errors;
}

export function toSubmitPayload(values: StudentFormValues): StudentSubmitPayload {
  return {
    roll_number: normalizeRollNumber(values.roll_number),
    full_name: values.full_name.trim(),
    email: values.email.trim().toLowerCase(),
    department: values.department.trim(),
    semester: values.semester,
    github_url: values.github_url.trim() || null,
    portfolio_url: values.portfolio_url.trim() || null,
    skills: parseSkillsInput(values.skills_input),
    bio_note: values.bio_note.trim() || null,
  };
}

export function studentToFormValues(student: StudentRecord): StudentFormValues {
  return {
    roll_number: student.roll_number,
    full_name: student.full_name,
    email: student.email,
    department: student.department,
    semester: student.semester,
    github_url: student.github_url ?? '',
    portfolio_url: student.portfolio_url ?? '',
    skills_input: student.skills.join(', '),
    bio_note: student.bio_note ?? '',
  };
}

export function mapServerFieldErrors(details?: FieldValidationError[]): Record<string, string> {
  if (!details || details.length === 0) return {};
  const mapped: Record<string, string> = {};
  for (const item of details) {
    if (!mapped[item.field]) {
      mapped[item.field] = item.message;
    }
  }
  return mapped;
}
