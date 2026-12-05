import { PlatformWorkspace } from './workspace';
export default function Page() {
  return <PlatformWorkspace apiOrigin={process.env.LEASH_API_URL || 'http://127.0.0.1:3002'} />;
}
