import { ArrowRight, Loader2, Search } from 'lucide-react';
import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { ApiClientError, lookupStudent } from '../lib/api';
import { normalizeRollNumber, studentToFormValues, validateRollNumber } from '../lib/validation';
import type { StudentRecord } from '../types/student';
import { DossierCard } from './DossierCard';
import { type BannerTone, StatusBanner } from './StatusBanner';
import { StudentForm } from './StudentForm';

export interface LookupTarget {
  rollNumber: string;
  seq: number;
  preloadedRecord?: StudentRecord | null;
}

interface LookupViewProps {
  target: LookupTarget | null;
  onSwitchToCreate: (rollNumber: string) => void;
}

interface LookupBannerState {
  tone: BannerTone;
  title: string;
  message: string;
  notFoundRoll?: string;
}

export function LookupView({ target, onSwitchToCreate }: LookupViewProps) {
  const [query, setQuery] = useState(target ? normalizeRollNumber(target.rollNumber) : '');
  const [inputError, setInputError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [record, setRecord] = useState<StudentRecord | null>(target?.preloadedRecord ?? null);
  const [isEditing, setIsEditing] = useState(false);
  const [banner, setBanner] = useState<LookupBannerState | null>(null);

  const executeLookup = useCallback(async (rawRoll: string) => {
    const normalized = normalizeRollNumber(rawRoll);
    setQuery(normalized);
    setBanner(null);
    setIsEditing(false);

    const validationErr = validateRollNumber(normalized);
    if (validationErr) {
      setInputError(validationErr);
      setRecord(null);
      return;
    }

    setInputError(null);
    setLoading(true);

    try {
      const res = await lookupStudent(normalized);
      setRecord(res.data);
    } catch (err) {
      setRecord(null);
      if (err instanceof ApiClientError) {
        if (err.status === 404) {
          setBanner({
            tone: 'not-found',
            title: `No dossier found for ${normalized}`,
            message: err.message,
            notFoundRoll: normalized,
          });
        } else if (err.status === 400) {
          setInputError(err.message);
        } else {
          setBanner({
            tone: 'error',
            title: err.status === 503 ? 'Database not configured' : 'Lookup failed',
            message: err.message,
          });
        }
      } else {
        setBanner({
          tone: 'error',
          title: 'Unexpected error',
          message: 'Failed to retrieve student dossier.',
        });
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!target) return;

    if (target.preloadedRecord) {
      setQuery(target.preloadedRecord.roll_number);
      setRecord(target.preloadedRecord);
      setIsEditing(false);
      setBanner(null);
      setInputError(null);
      return;
    }

    void executeLookup(target.rollNumber);
  }, [target, executeLookup]);

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void executeLookup(query);
  }

  function handleEditSuccess(updated: StudentRecord) {
    setRecord(updated);
    setIsEditing(false);
    setBanner({
      tone: 'success',
      title: `Updated ${updated.roll_number}`,
      message: 'Dossier changes saved.',
    });
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <section className="panel-card" aria-labelledby="lookup-heading">
        <h2 id="lookup-heading" className="section-title" style={{ marginBottom: 14 }}>
          Find Student Dossier
        </h2>

        <form className="lookup-search-form" onSubmit={handleSearchSubmit} noValidate>
          <div className="lookup-input-wrap">
            <Search size={15} className="lookup-input-icon" aria-hidden="true" />
            <input
              type="text"
              aria-label="Roll number lookup"
              placeholder="Enter roll number (e.g., 24DCE042)"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value.toUpperCase());
                if (inputError) setInputError(null);
              }}
              className={`field-input mono lookup-input ${inputError ? 'invalid' : ''}`}
              aria-invalid={Boolean(inputError)}
            />
          </div>

          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? (
              <>
                <Loader2 size={15} className="spin" aria-hidden="true" />
                <span>Searching...</span>
              </>
            ) : (
              <span>Lookup</span>
            )}
          </button>
        </form>

        {inputError ? (
          <p className="field-error" style={{ marginTop: 8 }}>
            {inputError}
          </p>
        ) : (
          <p className="lookup-helper">
            Enter a student roll number such as 24DCE042 to recall or edit their dossier.
          </p>
        )}
      </section>

      {banner ? (
        <StatusBanner
          tone={banner.tone}
          title={banner.title}
          message={banner.message}
          action={
            banner.notFoundRoll ? (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => onSwitchToCreate(banner.notFoundRoll!)}
              >
                <span>Register {banner.notFoundRoll}</span>
                <ArrowRight size={14} aria-hidden="true" />
              </button>
            ) : null
          }
        />
      ) : null}

      {record && isEditing ? (
        <StudentForm
          mode="edit"
          initialValues={studentToFormValues(record)}
          onCancel={() => setIsEditing(false)}
          onSuccess={handleEditSuccess}
        />
      ) : null}

      {record && !isEditing ? (
        <DossierCard student={record} onStartEdit={() => setIsEditing(true)} />
      ) : null}
    </div>
  );
}
