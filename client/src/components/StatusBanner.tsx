import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react';
import type { ReactNode } from 'react';

export type BannerTone = 'success' | 'conflict' | 'error' | 'not-found';

interface StatusBannerProps {
  tone: BannerTone;
  title: string;
  message: string;
  action?: ReactNode;
}

export function StatusBanner({ tone, title, message, action }: StatusBannerProps) {
  const Icon =
    tone === 'success'
      ? CheckCircle2
      : tone === 'conflict'
        ? AlertTriangle
        : tone === 'not-found'
          ? Info
          : XCircle;

  return (
    <div className={`status-banner ${tone}`} role="status" aria-live="polite">
      <div className="status-banner-content">
        <Icon size={17} strokeWidth={1.9} className="status-banner-icon" aria-hidden="true" />
        <div>
          <p className="status-banner-title">{title}</p>
          <p className="status-banner-message">{message}</p>
        </div>
      </div>
      {action ? <div className="status-banner-actions">{action}</div> : null}
    </div>
  );
}
