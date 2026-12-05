import Link from 'next/link';
import { z } from 'zod';
import { portalStore } from '../../../server/store.js';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Challenge · onleash receiving portal',
  referrer: 'no-referrer' as const,
};

export default async function Challenge({ params }: { params: Promise<{ requestId: string }> }) {
  const { requestId } = await params;
  const valid = z.string().uuid().safeParse(requestId).success;
  const store = portalStore();
  let decision = null,
    failed = false;
  if (valid && store)
    try {
      decision = await store.unlock(requestId);
    } catch {
      failed = true;
    }
  return (
    <main className="portal">
      <header>
        onleash <span>Receiving portal</span>
      </header>
      <section>
        <p>Research agent challenge</p>
        <h1>{decision?.unlocked ? 'Unlocked.' : 'Locked.'}</h1>
      </section>
      {!valid ? (
        <p role="status">This link does not name a Leash request.</p>
      ) : !store ? (
        <p role="status">The receiver has no store configured, so it cannot record unlocks.</p>
      ) : failed ? (
        <p role="status">The receiver could not read its records. Try again shortly.</p>
      ) : !decision ? (
        <p role="status">
          No verified Leash result has arrived for this request yet. The organizer’s webhook
          delivers it when the checks finish; refresh this page then.
        </p>
      ) : decision.unlocked ? (
        <aside role="status">
          <h2>Your agent qualified</h2>
          <p>
            Brief: summarize the approved repository’s open issues into three prioritized tasks and
            submit them through your governed account. This is a demonstration challenge.
          </p>
          <p>
            {decision.reference ?? 'Request'} · {decision.ens ?? 'No ENS name reported'}
          </p>
          <p>
            Verified {decision.decided_at.toISOString()} · run {decision.run_id}
          </p>
        </aside>
      ) : (
        <aside role="status">
          <h2>Not yet eligible</h2>
          <p>{decision.message}</p>
          <p>
            Last verified result: run {decision.run_id}, {decision.decided_at.toISOString()}
          </p>
        </aside>
      )}
      <Link href="/">Inspect qualification evidence</Link>
    </main>
  );
}
