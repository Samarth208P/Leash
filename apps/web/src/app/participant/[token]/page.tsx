import type { Metadata } from 'next';
import { callbackStatuses, githubInstallConfig } from '@/lib/participant/github';
import { githubReturnMessage } from '@/lib/participant/messages';
import Link from 'next/link';
import { getParticipant } from '@/lib/participant/client';
import { ExpiredLinkWithdrawal } from './withdrawal';
import { RequestControls } from './offline';
import { ParticipantFlow } from './flow';
import { ErrorBubble, Info } from '../../chrome';
export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Agent setup · onleash',
  referrer: 'no-referrer',
  robots: { index: false, follow: false },
};
export default async function ParticipantPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ github?: string }>;
}) {
  const { token } = await params;
  const r = await getParticipant(token);
  const status = (await searchParams).github;
  const callback =
    r.ok &&
    githubReturnMessage(
      callbackStatuses.find((s) => s === status),
      r.data.resource_scope.repo,
    );
  return (
    <main className="work participant">
      <section className="band">
        <span className="chip">Participant setup</span>
        <h1>Review your setup request.</h1>
        <p className="intro">
          {r.ok ? r.data.reference : 'Review access before connecting your agent.'}
        </p>
        <div className="kv">
          <span>Repository</span>
          <span>{r.ok ? r.data.resource_scope.repo : '—'}</span>
        </div>
        <div className="kv">
          <span>Requested access</span>
          <span>
            {r.ok ? r.data.resource_scope.permissions.join(', ') : '—'}{' '}
            <Info label="About requested access">
              Your wallet signature applies to the exact consent statement below.
            </Info>
          </span>
        </div>
      </section>
      {r.ok ? (
        <>
          {callback && <p role="status">{callback.text}</p>}
          <ParticipantFlow
            token={token}
            view={r.data}
            githubReady={Boolean(githubInstallConfig())}
          />
        </>
      ) : (
        <>
          <ErrorBubble
            text={
              r.status === 404
                ? 'This invitation is invalid or expired. Ask the organizer for a new link.'
                : r.message
            }
          />
          <RequestControls token={token} />
          {r.status === 404 && <ExpiredLinkWithdrawal token={token} />}
          <div className="card">
            <h2>Review permissions</h2>
            <p>
              Load the organizer’s request to read the consent statement and sign with your wallet.
            </p>
            <div className="actions">
              <a className="btn black" href={'/participant/' + encodeURIComponent(token)}>
                Load request ↻
              </a>
              <Link className="btn" href="/setup">
                Use another invitation
              </Link>
            </div>
          </div>
        </>
      )}
    </main>
  );
}
