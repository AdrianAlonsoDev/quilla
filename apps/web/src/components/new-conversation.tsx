"use client";
import { useState } from "react";
import { businessDate, type Customer, type Agreement } from "@quilla/domain";
import { ActionForm } from "./action-form";
import { dateLabel } from "./format";
export function NewConversation({
  agreements,
  customers = [],
  caseNoun = "Incidencia",
  initialAgreement,
  initialCustomer,
  initialKind = "question",
}: {
  agreements: (Agreement & {
    productName: string;
    agreementLabel: string;
    caseLabel: string;
  })[];
  customers?: Customer[];
  /** What the business calls a claim when no contracted record is selected. */
  caseNoun?: string;
  initialAgreement?: string;
  initialCustomer?: string;
  initialKind?: "claim" | "question";
}) {
  const [kind, setKind] = useState<string>(initialKind);
  const linked = agreements.find((a) => a.id === initialAgreement);
  const [customer, setCustomer] = useState(
    customers.find((c) => c.id === (linked?.customerId ?? initialCustomer))
      ?.id ??
      customers[0]?.id ??
      "",
  );
  const [agreementId, setAgreementId] = useState(linked?.id ?? "");
  const selected = agreements.find((agreement) => agreement.id === agreementId);
  const claim = (selected?.caseLabel || caseNoun).toLocaleLowerCase("es");
  const insurance = claim === "siniestro";
  return (
    <ActionForm
      intent="case"
      label={kind === "claim" ? `Enviar ${claim}` : "Enviar consulta"}
      className="sheet stack"
    >
      <label className="field">
        ¿En qué podemos ayudarte?
        <select
          name="kind"
          value={kind}
          onChange={(e) => setKind(e.target.value)}
        >
          <option value="question">Tengo una consulta</option>
          <option value="claim">Abrir: {claim}</option>
        </select>
      </label>
      {customers.length > 0 && (
        <label className="field">
          Cliente
          <select
            name="customerId"
            value={customer}
            onChange={(e) => {
              setCustomer(e.target.value);
              setAgreementId("");
            }}
            required
          >
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} · {c.email}
              </option>
            ))}
          </select>
        </label>
      )}
      <label className="field">
        Referencia relacionada
        <select
          name="agreementId"
          value={agreementId}
          onChange={(e) => setAgreementId(e.target.value)}
        >
          <option value="">Consulta general / todavía no he contratado</option>
          {agreements
            .filter((a) => !customer || a.customerId === customer)
            .map((a) => (
              <option key={a.id} value={a.id}>
                {a.productName} · {a.reference} · {dateLabel(a.startsOn)}
              </option>
            ))}
        </select>
      </label>
      {selected && (
        <p className="notice">
          Sobre: {selected.agreementLabel} {selected.reference}. Esta referencia
          acompañará a tu conversación.
        </p>
      )}
      <label className="field">
        Asunto
        <input
          name="title"
          required
          minLength={4}
          maxLength={120}
          placeholder={
            kind === "claim"
              ? "Describe brevemente qué ha ocurrido"
              : "Ej. Quiero cambiar la fecha de inicio"
          }
        />
      </label>
      {kind === "claim" ? (
        <div className="form-grid">
          <label className="field">
            Fecha del incidente
            <input
              name="incidentDate"
              type="date"
              required
              max={businessDate()}
              defaultValue={businessDate()}
            />
          </label>
          <label className="field">
            Lugar
            <input
              name="incidentLocation"
              required
              maxLength={200}
              placeholder="Dónde ha ocurrido"
            />
          </label>
          <label className="field full">
            Tipo de incidente
            <select name="incidentType" required>
              <option value="">Selecciona una opción</option>
              {insurance ? (
                <>
                  <option>Accidente personal</option>
                  <option>Responsabilidad profesional</option>
                </>
              ) : (
                <option>Avería</option>
              )}
              <option>Daños materiales</option>
              <option>Problema con el servicio</option>
              <option>Otro</option>
            </select>
          </label>
        </div>
      ) : (
        <input type="hidden" name="incidentDate" value={businessDate()} />
      )}
      <label className="field">
        {kind === "claim" ? "Cuéntanos qué ocurrió" : "Tu mensaje"}
        <textarea
          name="description"
          required
          minLength={10}
          maxLength={5000}
          rows={5}
        />
      </label>
      <p className="muted">
        El equipo responderá aquí. Después de enviar podrás adjuntar documentos
        a la conversación.
      </p>
    </ActionForm>
  );
}
