import { NextResponse } from "next/server";
import { convertCsvToXlsx } from "../../lib/convert.js";

export const runtime = "nodejs";

export async function POST(req) {
  try {
    const form = await req.formData();
    const file = form.get("file");
    if (!file) return new NextResponse("File non fornito", { status: 400 });

    const text = await file.text();
    const buffer = convertCsvToXlsx(text);

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": 'attachment; filename="output.xlsx"'
      }
    });
  } catch (e) {
    console.error(e);
    return new NextResponse(e?.message || "Errore di conversione", { status: 500 });
  }
}
