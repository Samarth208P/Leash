import type { Metadata } from 'next';
import { getParticipant, isMockMode } from '@/lib/participant/client';
import { callbackStatuses, githubInstallConfig } from '@/lib/participant/github';
import { ParticipantFlow } from './flow';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Set up your agent · Leash',
  referrer: 'no-referrer',
  robots: { index: false, follow: false },
};

export default async function ParticipantPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ github?: string | string[] }>;
}) {
  const { token } = await params;
  const { github } = await searchParams;
  const githubReturn = callbackStatuses.find((status) => status === github);
  const mock = isMockMode();
  const result = await getParticipant(token);

  return (
    <main className="mx-auto max-w-2xl space-y-6 p-6 sm:p-12">
      {mock ? (
        <p
          role="note"
          className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900"
        >
          <strong>Mock API — local development only.</strong> This page is talking to an in-memory
          mock, not Leash. Nothing here is checked by Leash or sent to an organizer.
        </p>
      ) : null}
      <header>
        <p className="text-sm text-gray-500">Leash agent setup</p>
        <h1 className="mt-1 text-2xl font-semibold">
          {result.ok ? `Set up your agent for ${result.data.reference}` : 'Agent setup'}
        </h1>
        {result.ok ? (
          <p className="mt-2 text-gray-700">
            The organizer asked for an agent that can read{' '}
            <strong>{result.data.resource_scope.repo}</strong>. Leash will set it up and check it.
            You only need to do the steps below.
          </p>
        ) : null}
      </header>
      {result.ok ? (
        <ParticipantFlow
          token={token}
          view={result.data}
          mock={mock}
          githubReady={!mock && githubInstallConfig() !== null}
          githubReturn={githubReturn}
        />
      ) : (
        <section role="alert" className="rounded-lg border border-red-200 bg-red-50 p-5">
          <h2 className="font-semibold text-red-900">
            {result.status === 404 ? "This setup link isn't valid" : "This page couldn't load"}
          </h2>
          <p className="mt-2 text-sm text-red-900">
            {result.status === 404
              ? 'It may have expired or been mistyped. Setup links last one hour. Ask the organizer for a new one.'
              : result.code === 'api_unreachable'
                ? 'Leash is unreachable right now. Try again in a moment.'
                : result.message}
          </p>
        </section>
      )}
    </main>
  );
}
