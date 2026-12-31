import { liesNetzplan } from "./netzplan.ts";

interface Ende {
  node: string;
  port: string;
}
interface Plan {
  topology: {
    name: string;
    nodes: { id: string; type: string; position: { x: number; y: number } }[];
    edges: { id: string; ends: [Ende, Ende]; fault: unknown }[];
    scenarios?: unknown;
  };
}
export type Sollplan =
  { ok: true; name: string; text: string } | { ok: false; grund: string };

const ROUTER_LAN = ["lan1", "lan2", "lan3", "lan4"];

/**
 * Macht aus dem Ist-Netzplan einen Soll-Plan mit TI-Gateway. Umgebaut wird nur
 * der Regelfall: ein Konnektor zwischen Praxisnetz und Internet-Router. Alles
 * andere lehnt die Funktion ab, statt ein falsches Netz zu erzeugen.
 */
export function sollplan(ist: string): Sollplan {
  const geprueft = liesNetzplan(ist);
  if (!geprueft.ok) return geprueft;
  const datei = JSON.parse(ist) as Plan;
  const t = datei.topology;
  const nein = (grund: string): Sollplan => ({
    ok: false,
    grund: `${grund} Bitte ändere den Plan im TI Visualizer selbst.`,
  });

  const [kon, weitere] = t.nodes.filter((n) => n.type === "kon");
  if (!kon) return nein("Im Netzplan gibt es keinen Konnektor.");
  if (weitere) return nein("Der Netzplan hat mehrere Konnektoren.");
  const typ = new Map(t.nodes.map((n) => [n.id, n.type]));
  const gegenueber = (port: string) =>
    t.edges.flatMap(({ ends: [a, b] }) =>
      a.node === kon.id && a.port === port
        ? [b]
        : b.node === kon.id && b.port === port
          ? [a]
          : [],
    );
  const [router] = gegenueber("wan");
  if (!router || typ.get(router.node) !== "router")
    return nein("Der Konnektor hängt nicht an einem Internet-Router.");
  // Alles, was am Konnektor hing, etwa Switch oder CardLink, geht an den Router
  const intern = gegenueber("lan").filter((e) => e.node !== router.node);

  const zugaenge = new Set(
    t.nodes.filter((n) => n.type === "vpn").map((n) => n.id),
  );
  const bleiben = t.edges.filter(({ ends }) =>
    ends.every((e) => e.node !== kon.id),
  );
  const belegt = new Set(
    bleiben.flatMap(({ ends }) =>
      ends.filter((e) => e.node === router.node).map((e) => e.port),
    ),
  );
  const [fuerGateway, ...frei] = ROUTER_LAN.filter((p) => !belegt.has(p));
  if (!fuerGateway || frei.length < intern.length)
    return nein("Am Router sind nicht genug Anschlüsse frei.");

  // Das Gateway steht beim Anbieter: rechts neben dem Plan
  kon.type = "gateway";
  kon.position = {
    x: Math.max(...t.nodes.map((n) => n.position.x)) + 320,
    y: kon.position.y,
  };
  delete (kon as { config?: unknown }).config;
  delete (kon as { label?: unknown }).label;

  // Die TI-Dienste hängen künftig am Gateway statt am VPN-Zugangsdienst
  const ti = bleiben.flatMap((k) => {
    const [a, b] = k.ends;
    const vpnA = zugaenge.has(a.node);
    const vpnB = zugaenge.has(b.node);
    if (!vpnA && !vpnB) return [k];
    const [vpn, anderes] = vpnA ? [a, b] : [b, a];
    return vpn.port === "zentral"
      ? [
          {
            ...k,
            ends: [{ node: kon.id, port: "ti" }, anderes] as [Ende, Ende],
          },
        ]
      : [];
  });
  const neu = (id: string, a: Ende, b: Ende) => ({
    id,
    ends: [a, b] as [Ende, Ende],
    fault: false,
  });
  t.edges = [
    ...ti,
    neu(
      "soll-gateway",
      { node: kon.id, port: "lan" },
      { node: router.node, port: fuerGateway },
    ),
    ...intern.map((e, i) =>
      neu(`soll-lan-${String(i + 1)}`, e, {
        node: router.node,
        port: frei[i] ?? "",
      }),
    ),
  ];
  t.nodes = t.nodes.filter((n) => !zugaenge.has(n.id));
  t.name = `${t.name.slice(0, 90)} (Soll)`;
  // Szenarien beziehen sich auf das alte Netz
  delete t.scenarios;
  return { ok: true, name: t.name, text: JSON.stringify(datei, null, 2) };
}
