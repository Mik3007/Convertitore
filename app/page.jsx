"use client";

import { useState } from "react";

function UploadForm() {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState(null);

  function onSelectFile(e) {
    const f = e.target.files?.[0] ?? null;
    setFile(f);
  }

  async function onSubmit(e) {
    e.preventDefault();
    setErr(null);
    if (!file) {
      setErr("Seleziona un file CSV.");
      return;
    }

    setLoading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);

      const res = await fetch("/api/convert", {
        method: "POST",
        body: fd,
      });

      if (!res.ok) throw new Error(await res.text());

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "output.xlsx";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (e) {
      setErr(e.message || "Errore");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      style={{
        border: "1px solid #e5e7eb",
        padding: 16,
        borderRadius: 12,
        maxWidth: 520,
        width: "100%",
        boxShadow: "0 2px 8px rgba(0,0,0,0.06)",
        background: "white",
      }}
    >
      <h1 style={{ fontSize: 20, fontWeight: 600, marginBottom: 12 }}>
        CSV → XLSX (convertitore)
      </h1>

      <div style={{ marginBottom: 12 }}>
        <label style={{ display: "block", fontSize: 14, marginBottom: 6 }}>
          Seleziona il file CSV
        </label>
        <input
          type="file"
          accept=".csv,text/csv"
          onChange={onSelectFile}
          style={{ display: "block", width: "100%" }}
        />
        <div style={{ fontSize: 12, color: "#6b7280", marginTop: 6 }}>
          {file ? `File scelto: ${file.name}` : "Nessun file selezionato"}
        </div>
      </div>

      <button
        type="submit"
        disabled={loading}
        style={{
          background: "black",
          color: "white",
          border: 0,
          borderRadius: 8,
          padding: "8px 14px",
          cursor: "pointer",
          opacity: loading ? 0.6 : 1,
        }}
      >
        {loading ? "Elaboro..." : "Converti e scarica XLSX"}
      </button>

      {err && (
        <p style={{ color: "#dc2626", fontSize: 13, marginTop: 8 }}>
          {err}
        </p>
      )}
    </form>
  );
}

export default function Page() {
  return (
    <main
      style={{
        minHeight: "100dvh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
        background: "#f8fafc",
      }}
    >
      <UploadForm />
    </main>
  );
}
