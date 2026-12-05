import { useEffect, useState } from 'react';
import { Header } from './components/Header';
import { type LookupTarget, LookupView } from './components/LookupView';
import { ModeTabs } from './components/ModeTabs';
import { StudentForm } from './components/StudentForm';
import { fetchHealth } from './lib/api';
import type { HealthResponse, PortalMode, StudentRecord } from './types/student';

export function App() {
  const [mode, setMode] = useState<PortalMode>('submit');
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthLoading, setHealthLoading] = useState(true);

  const [prefillCreateRoll, setPrefillCreateRoll] = useState<string>('');
  const [lookupTarget, setLookupTarget] = useState<LookupTarget | null>(null);

  useEffect(() => {
    let active = true;
    fetchHealth()
      .then((res) => {
        if (active) setHealth(res);
      })
      .catch(() => {
        if (active) setHealth(null);
      })
      .finally(() => {
        if (active) setHealthLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  function handleSwitchToLookup(rollNumber: string, preloadedRecord?: StudentRecord) {
    setLookupTarget((prev) => ({
      rollNumber,
      seq: (prev?.seq ?? 0) + 1,
      preloadedRecord: preloadedRecord ?? null,
    }));
    setMode('lookup');
  }

  function handleSwitchToCreate(rollNumber: string) {
    setPrefillCreateRoll(rollNumber);
    setMode('submit');
  }

  return (
    <div className="app-shell">
      <div className="app-container">
        <Header health={health} healthLoading={healthLoading} />
        <ModeTabs activeMode={mode} onChangeMode={setMode} />

        <main>
          {mode === 'submit' ? (
            <StudentForm
              mode="create"
              prefillRollNumber={prefillCreateRoll}
              onSuccess={() => {
                setPrefillCreateRoll('');
              }}
              onSwitchToLookup={handleSwitchToLookup}
            />
          ) : (
            <LookupView target={lookupTarget} onSwitchToCreate={handleSwitchToCreate} />
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
