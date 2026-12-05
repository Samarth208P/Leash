import { RequestRecord } from '../../../workspace';
export const metadata = { title: 'Evidence report' };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <RequestRecord report id={(await params).id} />;
}
