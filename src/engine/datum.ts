const TAG = 86_400_000;

/** Datum als `JJJJ-MM-TT`, gerechnet in UTC, damit die Sommerzeit keinen Tag verschiebt. */
export const tageZurueck = (datum: string, tage: number): string =>
  new Date(Date.parse(datum) - tage * TAG).toISOString().slice(0, 10);

export const tageZwischen = (von: string, bis: string): number =>
  Math.round((Date.parse(bis) - Date.parse(von)) / TAG);

export const deutsch = (datum: string): string =>
  datum.split("-").reverse().join(".");
