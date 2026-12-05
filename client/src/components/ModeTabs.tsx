import type { PortalMode } from '../types/student';

interface ModeTabsProps {
  activeMode: PortalMode;
  onChangeMode: (mode: PortalMode) => void;
}

export function ModeTabs({ activeMode, onChangeMode }: ModeTabsProps) {
  return (
    <nav className="mode-tabs" aria-label="Portal modes">
      <button
        type="button"
        className={`mode-tab ${activeMode === 'submit' ? 'active' : ''}`}
        onClick={() => onChangeMode('submit')}
        aria-pressed={activeMode === 'submit'}
      >
        Submit Student Record
      </button>

      <button
        type="button"
        className={`mode-tab ${activeMode === 'lookup' ? 'active' : ''}`}
        onClick={() => onChangeMode('lookup')}
        aria-pressed={activeMode === 'lookup'}
      >
        Roll-Number Lookup
      </button>
    </nav>
  );
}
