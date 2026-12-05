import { cookies } from 'next/headers';
import Link from 'next/link';
import { connectionConfig, connectionCookie } from './config';
import { ConnectDemo } from './view';
export const metadata = { referrer: 'no-referrer' as const };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ connected?: string; error?: string }>;
}) {
  const config = connectionConfig(),
    query = await searchParams;
  return (
    <main className="portal">
      <header>
        onleash <span>Organization connection demo</span>
      </header>
      <h1>Bring your agent.</h1>
      <p>Connect an agent through Leash, then request access to this event’s protected resource.</p>
      {config ? (
        <ConnectDemo
          connected={Boolean((await cookies()).get(connectionCookie))}
          callback={query.connected === '1'}
          failed={Boolean(query.error)}
        />
      ) : (
        <p role="status">
          Set the Leash event, role, resource, organization key and callback configuration to enable
          this integration. See the receiving portal README.
        </p>
      )}
      <Link href="/">Inspect qualification evidence</Link>
    </main>
  );
}
