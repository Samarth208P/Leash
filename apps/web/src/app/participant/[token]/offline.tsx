'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { notify } from '../../chrome';
import { reloadRequest } from './actions';
export function RequestControls({ token }: { token: string }) {
  const [busy, set] = useState(false),
    router = useRouter();
  async function resume() {
    set(true);
    try {
      const r = await reloadRequest(token);
      if (r.ok) router.refresh();
      else
        notify(
          r.status === 404
            ? 'This invitation is invalid or expired. Ask for a new invitation.'
            : r.message,
        );
    } catch {
      notify('Could not reach the onleash API. Try again.');
    } finally {
      set(false);
    }
  }
  return (
    <section className="card">
      <h2>Setup actions</h2>
      <p>Each action loads the current request and its authorized scope before continuing.</p>
      <div className="actions">
        {['Review consent', 'Connect wallet', 'Connect GitHub', 'Verify agent control'].map((s) => (
          <button key={s} className="btn" disabled={busy} onClick={() => void resume()}>
            {s}
          </button>
        ))}
      </div>
    </section>
  );
}
