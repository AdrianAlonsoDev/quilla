"use client";
import { useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import { mutate } from "../server/actions";
export function ConversationRefresh({
  caseId,
  sequence = 0,
}: {
  caseId?: string;
  sequence?: number;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  useEffect(() => {
    const read = () => {
      if (caseId && sequence && document.visibilityState === "visible") {
        const data = new FormData();
        data.set("intent", "case-read");
        data.set("id", caseId);
        data.set("sequence", String(sequence));
        startTransition(async () => {
          await mutate({}, data);
        });
      }
    };
    read();
    document.addEventListener("visibilitychange", read);
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, 15000);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", read);
    };
  }, [caseId, sequence, router]);
  return (
    <div className="row conversation-refresh">
      <button
        type="button"
        className="button secondary small"
        disabled={pending}
        onClick={() => startTransition(() => router.refresh())}
      >
        {pending ? "Buscando mensajes…" : "Buscar mensajes nuevos"}
      </button>
    </div>
  );
}
