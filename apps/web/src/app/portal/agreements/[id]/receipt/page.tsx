import { ReceiptDetail } from "../../../../../components/receipt";
export const metadata = { title: "Recibo de pago" };
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return <ReceiptDetail id={(await params).id} base="/portal" />;
}
