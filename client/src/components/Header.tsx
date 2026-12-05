import type { HealthResponse } from '../types/student';

interface HeaderProps {
  health: HealthResponse | null;
  healthLoading: boolean;
}

export function Header({ health, healthLoading }: HeaderProps) {
  let statusClass = 'conn-text';
  let statusText = '';

  if (!healthLoading) {
    if (!health) {
      statusClass = 'conn-text offline';
      statusText = 'API offline';
    } else if (health.database.status === 'connected') {
      statusClass = 'conn-text connected';
      statusText = 'Database connected';
    } else if (health.database.status === 'not_configured') {
      statusClass = 'conn-text warning';
      statusText = 'Database key missing';
    } else {
      statusClass = 'conn-text warning';
      statusText = 'Database unreachable';
    }
  }

  return (
    <header className="app-header">
      <div>
        <h1 className="brand-title">Student Dossier &amp; Roll-Number Lookup Portal</h1>
        <p className="brand-subtitle">
          Submit a student record once and recall or update it anytime by roll number.
        </p>
      </div>
      {statusText ? (
        <span className={statusClass} role="status" aria-live="polite">
          {statusText}
        </span>
      ) : null}
    </header>
  );
}
