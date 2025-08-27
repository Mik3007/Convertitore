// lib/convert.js
// -----------------------------------------------------------------------------
// Questo modulo contiene TUTTA la logica di conversione CSV -> XLSX
// con le regole che abbiamo definito:
//
// - Raggruppo per Polizza
// - "Premio Lordo Titolo" = somma di "Totale" su tutte le righe della polizza
// - "Premio Lordo OCTO"   = somma di "Totale" delle righe OLTRE la prima (costo box)
// - Per le altre colonne prendo i valori dalla PRIMA riga della polizza
// - Applico la mappatura colonne richiesta
// -----------------------------------------------------------------------------

import Papa from "papaparse";
import * as XLSX from "xlsx";

// Converte stringhe con virgole/punti in numeri JS
function toNumberIT(x) {
  if (x === null || x === undefined) return 0;
  let s = String(x).trim();
  if (!s) return 0;
  // Se contiene . e , -> rimuovo i punti (migliaia) e uso la virgola come separatore decimale
  if (s.includes(".") && s.includes(",")) {
    s = s.replace(/\./g, "").replace(",", ".");
  } else if (s.includes(",") && !s.includes(".")) {
    s = s.replace(",", ".");
  }
  const v = Number(s);
  return Number.isFinite(v) ? v : 0;
}

// Funzione principale: input = contenuto CSV come stringa + separatore; output = Buffer XLSX
export function convertCsvToXlsx(csvText) {
  const parsed = Papa.parse(csvText, {
    header: true,
    delimiter: ";",   // <-- fisso a punto e virgola
    skipEmptyLines: true,
  });

  // Aggiungo __ord per ricordare l'ordine originale (serve a capire "prima riga")
  const rows = (parsed.data || []).map((r, idx) => ({ __ord: idx, ...r }));

  // 2) Validazione minima: servono queste colonne
  const needCols = ["Totale", "Polizza", "Contraente"];
  for (const c of needCols) {
    if (!rows.some((r) => Object.prototype.hasOwnProperty.call(r, c))) {
      throw new Error(`Colonna richiesta non trovata nel CSV: "${c}"`);
    }
  }

  // 3) Raggruppo per Polizza
  const byPolizza = new Map();
  for (const r of rows) {
    const key = String(r["Polizza"] ?? "").trim();
    if (!key) continue;
    if (!byPolizza.has(key)) byPolizza.set(key, []);
    byPolizza.get(key).push(r);
  }

  // 4) Costruisco le righe finali seguendo la mappatura decisa
  const outputRows = [];

  for (const [polizza, arr] of byPolizza.entries()) {
    // Ordino per ordine originale così la PRIMA riga è quella "base"
    arr.sort((a, b) => (a.__ord ?? 0) - (b.__ord ?? 0));
    const first = arr[0];

    // Somme "Totale"
    const totals = arr.map((r) => toNumberIT(r["Totale"]));
    const sumAll = totals.reduce((a, b) => a + b, 0);        // Premio Lordo Titolo
    const sumExtra = totals.slice(1).reduce((a, b) => a + b, 0); // Premio Lordo OCTO (costo box)

    // ---- MAPPATURA (CSV -> XLSX) ------------------------------------------------
    const rowOut = {
      // Nominativo - Contraente
      "Nominativo": String(first["Contraente"] ?? "").trim(),

      // Numero Polizza - Polizza
      "Numero Polizza": polizza,

      // Numero Polizza sostituita - lasciare vuoto
      "Numero Polizza Sostituita": "",

      // Premio Lordo Titolo - Totale (somma su tutte le righe della polizza)
      "Premio Lordo Titolo": Number(sumAll.toFixed(2)),

      // Data Scadenza Titolo - Eff.Titolo
      "Data Scadenza Titolo": String(first["Eff.Titolo"] ?? "").trim(),

      // Data di Incasso - Effettivo Pag
      "Data di Incasso": String(first["Effettivo Pag"] ?? "").trim(),

      // Data Esito - Data Esito
      "Data Esito": String(first["Data Esito"] ?? "").trim(),

      // Esito Titolo - Esito
      "Esito Titolo": String(first["Esito"] ?? "").trim(),

      // Provvigioni Acquisto Collaboratori - Pr.Acq.
      "Provvigioni Acquisto Collaboratori": Number(
        toNumberIT(first["Pr.Acq."]).toFixed(2)
      ),

      // Provvigioni Incasso Collaboratori - Pr.Inc.
      "Provvigioni Incasso Collaboratori": Number(
        toNumberIT(first["Pr.Inc."]).toFixed(2)
      ),

      // Codice Quietanzamento - Subag
      "Codice Quietanzamento": String(first["Subag"] ?? "").trim(),

      // Codice UV Principale - Subag
      "Codice UV Principale": String(first["Subag"] ?? "").trim(),

      // Ramo Gestione - Ramo
      "Ramo Gestione": String(first["Ramo"] ?? "").trim(),

      // Settore - Ramo
      "Settore": String(first["Ramo"] ?? "").trim(),

      // Questi campi vanno lasciati vuoti
      "Codice Stato": "",
      "Numero ristampe": "",
      "Frazionamento": "",
      "Codice Cliente": "",
      "Numero Documento": "",
      "Targa": "",

      // Provvigioni Acquisto Direzione - Pr.Acq.
      "Provvigioni Acquisto Direzione": Number(
        toNumberIT(first["Pr.Acq."]).toFixed(2)
      ),

      // Provvigioni Incasso Direzione - Pr.Inc.
      "Provvigioni Incasso Direzione": Number(
        toNumberIT(first["Pr.Inc."]).toFixed(2)
      ),

      // Premio Lordo OCTO - costo box (somma delle righe oltre la prima)
      "Premio Lordo OCTO": Number(sumExtra.toFixed(2)),

      // Diritti Annui - vuoto
      "Diritti Annui": "",
    };
    // -----------------------------------------------------------------------------

    outputRows.push(rowOut);
  }

  // Ordino per Numero Polizza (comodo)
  outputRows.sort((a, b) =>
    String(a["Numero Polizza"]).localeCompare(String(b["Numero Polizza"]))
  );

  // 5) Creo il workbook XLSX in memoria e lo ritorno come Buffer
  const ws = XLSX.utils.json_to_sheet(outputRows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Foglio1");
  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
  return buf;
}
