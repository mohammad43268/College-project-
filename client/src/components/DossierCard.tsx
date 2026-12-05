import { ArrowUpRight, Pencil } from 'lucide-react';
import type { StudentRecord } from '../types/student';

interface DossierCardProps {
  student: StudentRecord;
  onStartEdit: () => void;
}

function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return new Intl.DateTimeFormat('en-GB', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}

export function DossierCard({ student, onStartEdit }: DossierCardProps) {
  return (
    <article className="dossier-card" aria-label={`Student dossier for ${student.roll_number}`}>
      <div className="dossier-top">
        <div>
          <div className="dossier-meta-line">
            <span className="dossier-roll">{student.roll_number}</span>
            <span className="dossier-verified">Verified</span>
          </div>
          <h3 className="dossier-name">{student.full_name}</h3>
          <p className="dossier-dept">
            {student.department} · Semester {student.semester}
          </p>
        </div>

        <button type="button" className="btn-secondary" onClick={onStartEdit}>
          <Pencil size={14} aria-hidden="true" />
          <span>Edit Record</span>
        </button>
      </div>

      <div className="dossier-rows">
        <div className="dossier-row">
          <span className="row-label">Email</span>
          <a href={`mailto:${student.email}`} className="row-value row-link">
            <span>{student.email}</span>
          </a>
        </div>

        <div className="dossier-row">
          <span className="row-label">Department &amp; Semester</span>
          <span className="row-value">
            {student.department}, Sem {student.semester}
          </span>
        </div>

        <div className="dossier-row">
          <span className="row-label">GitHub</span>
          {student.github_url ? (
            <a
              href={student.github_url}
              target="_blank"
              rel="noopener noreferrer"
              className="row-value row-link"
            >
              <span>{student.github_url}</span>
              <ArrowUpRight size={14} aria-hidden="true" />
            </a>
          ) : (
            <span className="row-value muted">Not provided</span>
          )}
        </div>

        <div className="dossier-row">
          <span className="row-label">Portfolio</span>
          {student.portfolio_url ? (
            <a
              href={student.portfolio_url}
              target="_blank"
              rel="noopener noreferrer"
              className="row-value row-link"
            >
              <span>{student.portfolio_url}</span>
              <ArrowUpRight size={14} aria-hidden="true" />
            </a>
          ) : (
            <span className="row-value muted">Not provided</span>
          )}
        </div>

        <div className="dossier-row full">
          <span className="row-label">Skills</span>
          {student.skills.length > 0 ? (
            <div className="skills-preview">
              {student.skills.map((skill) => (
                <span key={skill} className="skill-tag">
                  {skill}
                </span>
              ))}
            </div>
          ) : (
            <span className="row-value muted">None listed</span>
          )}
        </div>

        <div className="dossier-row full">
          <span className="row-label">Academic &amp; Project Note</span>
          {student.bio_note ? (
            <p className="bio-copy">{student.bio_note}</p>
          ) : (
            <span className="row-value muted">No summary added</span>
          )}
        </div>
      </div>

      <footer className="dossier-timestamps">
        <span title={student.created_at}>Created {formatTimestamp(student.created_at)}</span>
        <span title={student.updated_at}>Updated {formatTimestamp(student.updated_at)}</span>
      </footer>
    </article>
  );
}
