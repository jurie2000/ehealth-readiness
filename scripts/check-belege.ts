// Prüft lokal alle AFO-Belege des Katalogs gegen SpecRagify. Kundendaten sind nicht beteiligt.
import { resolve } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { ladeKatalog } from "../src/katalog/laden.ts";
import { ohneRevision, vergleiche } from "./vergleich.ts";

const url = process.env["SPECRAGIFY_URL"];
const token = process.env["SPECRAGIFY_TOKEN"];

const transport = url
  ? new StreamableHTTPClientTransport(new URL(url), {
      requestInit: {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      },
    })
  : new StdioClientTransport({
      command: "docker",
      args: [
        ...["run", "-i", "--rm"],
        "-e",
        "SPRING_DATASOURCE_URL=jdbc:postgresql://host.docker.internal:5432/specragify",
        "-e",
        "SPRING_AI_OLLAMA_BASE_URL=http://host.docker.internal:11434",
        "specragify",
      ],
    });

const client = new Client({ name: "ehealth-readiness", version: "0.1.0" });
// Die Typen des SDK sind nicht für exactOptionalPropertyTypes gebaut
await client.connect(transport);

let abweichungen = 0;
let geprueft = 0;
try {
  for (const modul of ladeKatalog(resolve("katalog")))
    for (const frage of modul.fragen)
      for (const q of frage.quellen) {
        if (q.typ !== "afo") continue;
        const r = await client.callTool({
          name: "get_afo",
          arguments: { afoId: ohneRevision(q.id) },
        });
        const text = (r.content as { type: string; text?: string }[])
          .map((c) => c.text ?? "")
          .join("");
        const befunde = vergleiche(q, { text, fehler: r.isError === true });
        geprueft++;
        abweichungen += befunde.length;
        for (const b of befunde)
          console.log(`${modul.id} ${frage.id}, ${q.id}: ${b}`);
      }
} finally {
  await client.close();
}
console.log(`${geprueft} Belege geprüft, ${abweichungen} Abweichungen.`);
process.exitCode = abweichungen ? 1 : 0;
