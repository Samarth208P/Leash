import { RequestRecord } from '../../workspace';
export const metadata = { title: 'Request details' };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <RequestRecord id={(await params).id} />;
}
