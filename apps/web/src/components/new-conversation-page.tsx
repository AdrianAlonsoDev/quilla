import { PageHeading } from "@quilla/ui";
import { actor, operations, vocabulary } from "../server/container";
import { NewConversation } from "./new-conversation";
export async function NewConversationPage({
  searchParams,
}: {
  searchParams: Promise<{
    agreement?: string;
    customer?: string;
    kind?: string;
  }>;
}) {
  const user = await actor();
  const nouns = vocabulary(user.workspaceId);
  const { agreement, customer, kind } = await searchParams;
  const { agreements } = operations.overview(user);
  return (
    <>
      <PageHeading
        eyebrow="Atención al cliente"
        title="Hablemos"
        description={`Consultas y ${nouns.cases.toLocaleLowerCase("es")}: tu mensaje y sus documentos quedarán juntos.`}
      />
      <div className="narrow">
        <NewConversation
          agreements={agreements.map((a) => {
            const { offer } = operations.agreement(user, a.id);
            return {
              ...a,
              productName: offer.snapshot.name,
              agreementLabel: offer.snapshot.labels.agreement,
              caseLabel: offer.snapshot.labels.case,
            };
          })}
          caseNoun={nouns.case}
          initialAgreement={agreement}
          initialCustomer={customer}
          initialKind={kind === "claim" ? "claim" : "question"}
          customers={
            user.role !== "customer"
              ? operations.customers(user).map((c) => ({ ...c }))
              : undefined
          }
        />
      </div>
    </>
  );
}
