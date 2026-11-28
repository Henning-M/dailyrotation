// Show view (shared via screen share, e.g. next to the Jira board). Shows only the order until the reveal.
// Tab title and URL stay neutral. The ranking can be revealed right here (two-step button) or in the moderator view.

import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import { ConfirmButton } from '../components/ConfirmButton';
import type { ShowState } from '../../shared/types';

export function Show() {
  const [state, setState] = useState<ShowState | null>(null);
  const [offline, setOffline] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.title = 'Daily';
  }, []);

  const refresh = useCallback(async () => {
    try {
      setState(await api.show());
      setOffline(false);
    } catch {
      setOffline(true);
    }
  }, []);

  useEffect(() => {
    refresh();
    const t = setInterval(refresh, 2000);
    return () => clearInterval(t);
  }, [refresh]);

  const reveal = async () => {
    setBusy(true);
    setError(null);
    try {
      await api.reveal();
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  if (!state || state.phase === 'idle') {
    return (
      <main className="show show-idle">
        <p>{state ? 'Waiting for the draw…' : 'Loading…'}</p>
      </main>
    );
  }

  return (
    <main className="show">
      {state.reveal && (
        <div className="show-reveal">
          <div className="show-reveal-kicker">It was…</div>
          <div className="show-reveal-title">{state.reveal.title}</div>
          <div className="show-reveal-source">Source: {state.reveal.source}</div>
        </div>
      )}
      <ol className="show-list">
        {state.rows.map((r) => (
          <li key={r.rank}>
            <span className="show-rank">#{r.rank}</span>
            <span className="show-label">{r.label}</span>
            <span className="show-dash">–</span>
            <span className="show-member">{r.memberName}</span>
            {r.value && <span className="show-value">{r.value}</span>}
          </li>
        ))}
      </ol>
      {state.phase === 'drawn' && (
        <div className="show-actions">
          <ConfirmButton label="Reveal the list" confirmLabel="Click again to reveal" onConfirm={reveal} disabled={busy} />
        </div>
      )}
      {error && <div className="show-error">{error}</div>}
      {offline && <div className="show-offline">connection lost – retrying</div>}
    </main>
  );
}
