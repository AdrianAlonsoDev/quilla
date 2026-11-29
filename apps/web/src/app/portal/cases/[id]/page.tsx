import { CaseDetail } from "../../../../components/detail-pages";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return <CaseDetail id={(await params).id} base="/portal" />;
}
