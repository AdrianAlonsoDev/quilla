import { AgreementDetail } from "../../../../components/detail-pages";
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ pago?: string }>;
}) {
  return (
    <AgreementDetail
      id={(await params).id}
      base="/portal"
      payment={(await searchParams).pago}
    />
  );
}
