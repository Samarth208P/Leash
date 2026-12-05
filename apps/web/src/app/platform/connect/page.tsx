import { ConnectionPage } from '../workspace';
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ event?: string; session?: string }>;
}) {
  const query = await searchParams;
  return <ConnectionPage eventId={query.event ?? ''} sessionId={query.session ?? ''} />;
}
