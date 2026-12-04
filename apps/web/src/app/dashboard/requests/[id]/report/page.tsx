import { RequestRecord } from '../../../workspace';
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <RequestRecord report id={(await params).id} />;
}
