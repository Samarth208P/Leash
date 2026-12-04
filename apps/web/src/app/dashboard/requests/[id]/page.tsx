import { RequestRecord } from '../../workspace';
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <RequestRecord id={(await params).id} />;
}
