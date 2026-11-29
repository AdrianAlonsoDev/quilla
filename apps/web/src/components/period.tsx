import { dateLabel, quantity } from "./format";
import { businessDate } from "@quilla/domain";
export function Period({
  start,
  end,
  pending = false,
}: {
  start: string;
  end: string;
  pending?: boolean;
}) {
  const today = businessDate();
  const first = Date.parse(start + "T00:00:00Z");
  const last = Date.parse(end + "T00:00:00Z") + 86400000;
  const current = Date.parse(today + "T00:00:00Z");
  const percent = Math.round(
    Math.max(0, Math.min(1, (current - first) / (last - first))) * 100,
  );
  const remaining = Math.max(0, Math.ceil((last - current) / 86400000));
  return (
    <div className="period">
      <div className="row between">
        <small>
          {pending && "Vigencia prevista: "}
          <time dateTime={start}>{dateLabel(start)}</time> →{" "}
          <time dateTime={end}>{dateLabel(end)}</time>
        </small>
        {!pending && (
          <small>
            {current < first
              ? "Empieza pronto"
              : remaining
                ? `${quantity(remaining, "día")} restantes`
                : "Periodo finalizado"}
          </small>
        )}
      </div>
      {!pending && current >= first && (
        <div
          className="period-bar"
          role="progressbar"
          aria-label="Tiempo transcurrido del periodo"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
        >
          <span className="period-fill" style={{ width: `${percent}%` }} />
        </div>
      )}
    </div>
  );
}
