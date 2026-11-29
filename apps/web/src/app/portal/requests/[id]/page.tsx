import { RequestDetail } from "../../../../components/detail-pages";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return <RequestDetail id={(await params).id} base="/portal" />;
}
