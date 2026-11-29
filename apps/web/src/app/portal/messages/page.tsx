import { Conversations } from "../../../components/conversations";
export default function Page({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; view?: string }>;
}) {
  return <Conversations base="/portal" searchParams={searchParams} />;
}
