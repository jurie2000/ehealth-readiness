import type { Assessment } from "../engine/assessment.ts";
import type { Ergebnis, Status } from "../engine/bewerten.ts";
import { deutsch } from "../engine/datum.ts";
import { befund, STATUS, TOR, URTEIL } from "../texte.ts";

const PFAD: Record<Status, string> = {
  rot: "M8 8l8 8M16 8l-8 8",
  ungeklaert: "M9.2 9.3a2.8 2.8 0 1 1 4.1 2.5c-.9.5-1.3 1-1.3 2M12 17v.01",
  gelb: "M12 6.5V13M12 17v.01",
  gruen: "M7 12.5l3.2 3.2L17 9",
};

/** Status nie nur über Farbe: jede Stufe hat ein eigenes Zeichen und einen Namen. */
export const StatusZeichen = ({ status }: { status: Status }) => (
  <svg
    className={`zeichen zeichen--${status}`}
    viewBox="0 0 24 24"
    role="img"
    aria-label={STATUS[status]}
  >
    <circle cx="12" cy="12" r="12" />
    <path d={PFAD[status]} />
  </svg>
);

export const Tore = ({ a, e }: { a: Assessment; e: Ergebnis }) => (
  <div className="tore">
    {(["projektstart", "go_live"] as const).map((t) => {
      const u = URTEIL[e.tore[t].urteil];
      return (
        <div key={t} className={`tor flaeche--${u.status}`}>
          <StatusZeichen status={u.status} />
          <div>
            <div className="tor__name">
              {TOR[t]}, {a.termine[t] ? deutsch(a.termine[t]) : "Termin offen"}
            </div>
            <div className="tor__urteil">{u.text}</div>
            <div className="leise">{befund(e.tore[t].zahlen)}</div>
          </div>
        </div>
      );
    })}
  </div>
);
