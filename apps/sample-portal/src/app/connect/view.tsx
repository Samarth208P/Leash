'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { disconnectEvent, useEventResource } from './actions';
export function ConnectDemo({
  connected,
  callback,
  failed,
}: {
  connected: boolean;
  callback: boolean;
  failed: boolean;
}) {
  const router = useRouter(),
    popup = useRef<Window | null>(null),
    [message, setMessage] = useState(failed ? 'Connection failed or expired. Start again.' : ''),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    const receive = (event: MessageEvent) => {
      if (
        event.origin === window.location.origin &&
        event.source === popup.current &&
        event.data?.type === 'leash-connected'
      )
        router.refresh();
    };
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, [router]);
  return (
    <section>
      {callback && connected ? (
        <>
          <h2>Your agent is connected.</h2>
          <button
            onClick={() => {
              if (window.opener) {
                window.opener.postMessage({ type: 'leash-connected' }, window.location.origin);
                window.close();
              } else router.replace('/connect');
            }}
          >
            Return to the event
          </button>
        </>
      ) : (
        <>
          <button
            onClick={() => {
              popup.current = window.open(
                '/connect/start',
                'leash-agent-connect',
                'popup,width=720,height=900',
              );
              if (!popup.current) window.location.assign('/connect/start');
            }}
          >
            Connect with Leash
          </button>
          {connected && (
            <>
              <p>
                Connection credential stored securely for this browser. Access is checked again for
                every operation.
              </p>
              <button
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  try {
                    const r = await useEventResource();
                    setMessage(r.ok ? (r.content ?? 'Authorized.') : (r.error ?? 'Denied.'));
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                {busy ? 'Checking permissions…' : 'Read protected event resource'}
              </button>
              <button
                onClick={async () => {
                  await disconnectEvent();
                  setMessage(
                    'Local credential removed. Revoke the connection in Leash to stop all access.',
                  );
                  router.refresh();
                }}
              >
                Disconnect this browser
              </button>
            </>
          )}
        </>
      )}
      <p role="status">{message}</p>
    </section>
  );
}
