import { resolve } from "node:path";
import type { Plugin } from "vite";
import { ladeKatalog } from "./laden.ts";

/** Stellt den geprüften Katalog als `virtual:katalog` bereit. Ein Fehler im YAML bricht den Build ab. */
export function katalogPlugin(wurzel = resolve("katalog")): Plugin {
  const id = "virtual:katalog";
  return {
    name: "katalog",
    resolveId: (quelle) => (quelle === id ? `\0${id}` : undefined),
    load(geladen) {
      if (geladen !== `\0${id}`) return undefined;
      return `export default ${JSON.stringify(ladeKatalog(wurzel))}`;
    },
    configureServer(server) {
      server.watcher.add(wurzel);
      server.watcher.on("change", (datei) => {
        if (!datei.startsWith(wurzel)) return;
        const modul = server.moduleGraph.getModuleById(`\0${id}`);
        if (modul) server.moduleGraph.invalidateModule(modul);
        server.ws.send({ type: "full-reload" });
      });
    },
  };
}
