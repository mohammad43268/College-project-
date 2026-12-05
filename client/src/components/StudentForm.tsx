import { ArrowRight, Loader2 } from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import { ApiClientError, createStudent, updateStudent } from '../lib/api';
import {
  mapServerFieldErrors,
  normalizeRollNumber,
  parseSkillsInput,
  toSubmitPayload,
  validateStudentForm,
} from '../lib/validation';
import { DEPARTMENTS, SEMESTERS, type StudentFormValues, type StudentRecord } from '../types/student';
import { type BannerTone, StatusBanner } from './StatusBanner';

interface StudentFormProps {
  mode: 'create' | 'edit';
  initialValues?: StudentFormValues;
  prefillRollNumber?: string;
  onSuccess: (student: StudentRecord) => void;
  onCancel?: () => void;
  onSwitchToLookup?: (rollNumber: string, preloadedRecord?: StudentRecord) => void;
}

const DEFAULT_VALUES: StudentFormValues = {
  roll_number: '',
  full_name: '',
  email: '',
  department: DEPARTMENTS[0],
  semester: 1,
  github_url: '',
  portfolio_url: '',
  skills_input: '',
  bio_note: '',
};

interface BannerState {
  tone: BannerTone;
  title: string;
  message: string;
  conflictRollNumber?: string;
  createdStudent?: StudentRecord;
}

export function StudentForm({
  mode,
  initialValues,
  prefillRollNumber,
  onSuccess,
  onCancel,
  onSwitchToLookup,
}: StudentFormProps) {
  const [values, setValues] = useState<StudentFormValues>(() => ({
    ...(initialValues ?? DEFAULT_VALUES),
    roll_number: prefillRollNumber
      ? normalizeRollNumber(prefillRollNumber)
      : (initialValues?.roll_number ?? ''),
  }));
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState<BannerState | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (initialValues) {
      setValues(initialValues);
      setFieldErrors({});
      setBanner(null);
    }
  }, [initialValues]);

  useEffect(() => {
    if (mode === 'create' && prefillRollNumber) {
      setValues((prev) => ({
        ...prev,
        roll_number: normalizeRollNumber(prefillRollNumber),
      }));
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next.roll_number;
        return next;
      });
    }
  }, [mode, prefillRollNumber]);

  const parsedSkills = parseSkillsInput(values.skills_input);
  const departmentOptions = DEPARTMENTS.includes(values.department as (typeof DEPARTMENTS)[number])
    ? [...DEPARTMENTS]
    : [values.department, ...DEPARTMENTS].filter(Boolean);

  function updateField<K extends keyof StudentFormValues>(key: K, nextValue: StudentFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: nextValue }));
    setFieldErrors((prev) => {
      const errorKey = key === 'skills_input' ? 'skills' : key;
      if (!prev[errorKey]) return prev;
      const copy = { ...prev };
      delete copy[errorKey];
      return copy;
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBanner(null);

    const validationErrors = validateStudentForm(values, {
      requireRollNumber: mode === 'create',
    });

    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      setBanner({
        tone: 'error',
        title: 'Check required fields',
        message: 'Correct the highlighted fields below before submitting.',
      });
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const payload = toSubmitPayload(values);
      if (mode === 'create') {
        const res = await createStudent(payload);
        setBanner({
          tone: 'success',
          title: `Saved dossier for ${res.data.roll_number}`,
          message: 'Record created. You can recall or edit it anytime from Roll-Number Lookup.',
          createdStudent: res.data,
        });
        setValues(DEFAULT_VALUES);
        onSuccess(res.data);
      } else {
        const { roll_number: _ignored, ...updatePayload } = payload;
        const res = await updateStudent(values.roll_number, updatePayload);
        onSuccess(res.data);
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (err.status === 409) {
          const conflictRoll = err.rollNumber ?? normalizeRollNumber(values.roll_number);
          setFieldErrors({ roll_number: `Roll number ${conflictRoll} is already registered.` });
          setBanner({
            tone: 'conflict',
            title: `${conflictRoll} already exists`,
            message: err.message,
            conflictRollNumber: conflictRoll,
          });
        } else if (err.status === 400) {
          const mapped = mapServerFieldErrors(err.details);
          if (Object.keys(mapped).length > 0) {
            setFieldErrors(mapped);
          }
          setBanner({
            tone: 'error',
            title: 'Invalid submission',
            message: err.message,
          });
        } else {
          setBanner({
            tone: 'error',
            title: err.status === 503 ? 'Database not configured' : 'Submission failed',
            message: err.message,
          });
        }
      } else {
        setBanner({
          tone: 'error',
          title: 'Unexpected error',
          message: 'An unexpected error occurred while saving the dossier.',
        });
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="panel-card" aria-labelledby="student-form-heading">
      <div className="section-head">
        <div>
          <h2 id="student-form-heading" className="section-title">
            {mode === 'create' ? 'Student Registration' : `Edit Dossier · ${values.roll_number}`}
          </h2>
          <p className="section-subtitle">
            {mode === 'create'
              ? 'Roll numbers are stored in uppercase and used as your unique lookup key.'
              : 'Update details below. Roll number stays locked.'}
          </p>
        </div>
        {mode === 'edit' && onCancel ? (
          <button type="button" className="btn-secondary" onClick={onCancel} disabled={submitting}>
            Cancel
          </button>
        ) : null}
      </div>

      {banner ? (
        <StatusBanner
          tone={banner.tone}
          title={banner.title}
          message={banner.message}
          action={
            banner.conflictRollNumber && onSwitchToLookup ? (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => onSwitchToLookup(banner.conflictRollNumber!)}
              >
                <span>Open {banner.conflictRollNumber}</span>
                <ArrowRight size={14} aria-hidden="true" />
              </button>
            ) : banner.createdStudent && onSwitchToLookup ? (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => onSwitchToLookup(banner.createdStudent!.roll_number, banner.createdStudent)}
              >
                <span>View Dossier</span>
                <ArrowRight size={14} aria-hidden="true" />
              </button>
            ) : null
          }
        />
      ) : null}

      <form onSubmit={handleSubmit} noValidate>
        <div className="form-grid">
          <div className="field-group">
            <label htmlFor="roll_number" className="field-label">
              Roll number<span className="field-required">*</span>
            </label>
            <input
              id="roll_number"
              name="roll_number"
              type="text"
              autoComplete="off"
              placeholder="24DCE042"
              disabled={mode === 'edit' || submitting}
              value={values.roll_number}
              onChange={(e) => updateField('roll_number', e.target.value.toUpperCase())}
              className={`field-input mono ${fieldErrors.roll_number ? 'invalid' : ''}`}
              aria-invalid={Boolean(fieldErrors.roll_number)}
            />
            {fieldErrors.roll_number ? <p className="field-error">{fieldErrors.roll_number}</p> : null}
          </div>

          <div className="field-group">
            <label htmlFor="full_name" className="field-label">
              Full name<span className="field-required">*</span>
            </label>
            <input
              id="full_name"
              name="full_name"
              type="text"
              placeholder="Aarav Patel"
              disabled={submitting}
              value={values.full_name}
              onChange={(e) => updateField('full_name', e.target.value)}
              className={`field-input ${fieldErrors.full_name ? 'invalid' : ''}`}
              aria-invalid={Boolean(fieldErrors.full_name)}
            />
            {fieldErrors.full_name ? <p className="field-error">{fieldErrors.full_name}</p> : null}
          </div>

          <div className="field-group">
            <label htmlFor="email" className="field-label">
              Email<span className="field-required">*</span>
            </label>
            <input
              id="email"
              name="email"
              type="email"
              placeholder="24dce042@charusat.edu.in"
              disabled={submitting}
              value={values.email}
              onChange={(e) => updateField('email', e.target.value)}
              className={`field-input ${fieldErrors.email ? 'invalid' : ''}`}
              aria-invalid={Boolean(fieldErrors.email)}
            />
            {fieldErrors.email ? <p className="field-error">{fieldErrors.email}</p> : null}
          </div>

          <div className="field-group">
            <label htmlFor="department" className="field-label">
              Department<span className="field-required">*</span>
            </label>
            <select
              id="department"
              name="department"
              disabled={submitting}
              value={values.department}
              onChange={(e) => updateField('department', e.target.value)}
              className={`field-select ${fieldErrors.department ? 'invalid' : ''}`}
              aria-invalid={Boolean(fieldErrors.department)}
            >
              {departmentOptions.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
            {fieldErrors.department ? <p className="field-error">{fieldErrors.department}</p> : null}
          </div>

          <div className="field-group field-full">
            <span className="field-label">
              Semester<span className="field-required">*</span>
            </span>
            <div className="semester-bar" role="radiogroup" aria-label="Semester">
              {SEMESTERS.map((sem) => {
                const selected = values.semester === sem;
                return (
                  <button
                    key={sem}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    disabled={submitting}
                    onClick={() => updateField('semester', sem)}
                    className={`semester-btn ${selected ? 'selected' : ''}`}
                  >
                    {sem}
                  </button>
                );
              })}
            </div>
            {fieldErrors.semester ? <p className="field-error">{fieldErrors.semester}</p> : null}
          </div>

          <div className="field-group">
            <div className="field-label-row">
              <label htmlFor="github_url" className="field-label">
                GitHub URL
              </label>
              <span className="field-muted">Optional</span>
            </div>
            <input
              id="github_url"
              name="github_url"
              type="url"
              placeholder="https://github.com/username"
              disabled={submitting}
              value={values.github_url}
              onChange={(e) => updateField('github_url', e.target.value)}
              className={`field-input ${fieldErrors.github_url ? 'invalid' : ''}`}
              aria-invalid={Boolean(fieldErrors.github_url)}
            />
            {fieldErrors.github_url ? <p className="field-error">{fieldErrors.github_url}</p> : null}
          </div>

          <div className="field-group">
            <div className="field-label-row">
              <label htmlFor="portfolio_url" className="field-label">
                Portfolio URL
              </label>
              <span className="field-muted">Optional</span>
            </div>
            <input
              id="portfolio_url"
              name="portfolio_url"
              type="url"
              placeholder="https://portfolio.example.dev"
              disabled={submitting}
              value={values.portfolio_url}
              onChange={(e) => updateField('portfolio_url', e.target.value)}
              className={`field-input ${fieldErrors.portfolio_url ? 'invalid' : ''}`}
              aria-invalid={Boolean(fieldErrors.portfolio_url)}
            />
            {fieldErrors.portfolio_url ? <p className="field-error">{fieldErrors.portfolio_url}</p> : null}
          </div>

          <div className="field-group field-full">
            <div className="field-label-row">
              <label htmlFor="skills_input" className="field-label">
                Skills
              </label>
              <span className="field-muted">Comma-separated</span>
            </div>
            <input
              id="skills_input"
              name="skills_input"
              type="text"
              placeholder="TypeScript, React, Node.js, PostgreSQL"
              disabled={submitting}
              value={values.skills_input}
              onChange={(e) => updateField('skills_input', e.target.value)}
              className={`field-input ${fieldErrors.skills ? 'invalid' : ''}`}
              aria-invalid={Boolean(fieldErrors.skills)}
            />
            {parsedSkills.length > 0 ? (
              <div className="skills-preview" aria-label="Parsed skill tags">
                {parsedSkills.map((tag) => (
                  <span key={tag} className="skill-tag">
                    {tag}
                  </span>
                ))}
              </div>
            ) : null}
            {fieldErrors.skills ? <p className="field-error">{fieldErrors.skills}</p> : null}
          </div>

          <div className="field-group field-full">
            <div className="field-label-row">
              <label htmlFor="bio_note" className="field-label">
                Academic &amp; project summary
              </label>
              <span className="field-muted">{values.bio_note.trim().length} / 1000</span>
            </div>
            <textarea
              id="bio_note"
              name="bio_note"
              placeholder="Focus areas, semester project, or coursework notes."
              disabled={submitting}
              value={values.bio_note}
              onChange={(e) => updateField('bio_note', e.target.value)}
              className={`field-textarea ${fieldErrors.bio_note ? 'invalid' : ''}`}
              aria-invalid={Boolean(fieldErrors.bio_note)}
            />
            {fieldErrors.bio_note ? <p className="field-error">{fieldErrors.bio_note}</p> : null}
          </div>
        </div>

        <div className="form-actions">
          {mode === 'edit' && onCancel ? (
            <button type="button" className="btn-secondary" onClick={onCancel} disabled={submitting}>
              Cancel
            </button>
          ) : null}

          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting ? (
              <>
                <Loader2 size={15} className="spin" aria-hidden="true" />
                <span>{mode === 'create' ? 'Submitting...' : 'Saving...'}</span>
              </>
            ) : (
              <span>{mode === 'create' ? 'Submit Dossier' : 'Save Changes'}</span>
            )}
          </button>
        </div>
      </form>
    </section>
  );
}
