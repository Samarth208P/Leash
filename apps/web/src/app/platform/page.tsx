import { PlatformWorkspace } from './workspace';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Agent platform' };
export default function Page() {
  return <PlatformWorkspace apiOrigin={process.env.LEASH_API_URL || 'http://127.0.0.1:3002'} />;
}
