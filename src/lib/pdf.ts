import "server-only";
import { jsPDF } from "jspdf";
import { autoTable } from "jspdf-autotable";
import { isoDate, tanggal } from "./format";

type Column = { label: string; align?: "right"; width?: number };

export type PdfReport = {
  title: string;
  /** Keterangan filter yang sedang aktif. */
  filters: string[];
  summary: { label: string; value: string }[];
  columns: Column[];
  rows: string[][];
  /** Baris total di akhir tabel, sejajar dengan kolom. */
  total?: string[];
  empty: string;
  landscape?: boolean;
  printedBy: string;
};

const GREEN: [number, number, number] = [15, 107, 45];
const INK: [number, number, number] = [28, 33, 28];
const MUTED: [number, number, number] = [100, 108, 100];
const LINE: [number, number, number] = [218, 222, 214];
const SOFT: [number, number, number] = [244, 247, 242];
const MARGIN = 14;

/** Font bawaan PDF hanya mengenal huruf Latin; tanda baca lain disamakan, sisanya jadi "?". */
const latin = (s: string) =>
  s
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2010-\u2015]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/[\u2000-\u200A\u202F]/g, " ")
    .replace(/[^\n\x20-\x7E\xA0-\xFF]/gu, "?");

export function pdfReport(r: PdfReport) {
  const doc = new jsPDF({ orientation: r.landscape ? "landscape" : "portrait", unit: "mm", format: "a4", compress: true });
  const width = doc.internal.pageSize.getWidth();
  const height = doc.internal.pageSize.getHeight();
  const inner = width - MARGIN * 2;
  const now = new Date();
  doc.setProperties({ title: r.title, author: "AgroSawit" });

  // kop
  doc.setFont("helvetica", "bold").setFontSize(15).setTextColor(...GREEN).text("AGROSAWIT", MARGIN, 18);
  doc.setFont("helvetica", "normal").setFontSize(8.5).setTextColor(...MUTED).text("Dashboard Gudang Pupuk", MARGIN, 23);
  doc.text(`Dicetak ${tanggal(now)}`, width - MARGIN, 18, { align: "right" });
  doc.text(latin(`Oleh ${r.printedBy}`), width - MARGIN, 23, { align: "right" });
  doc.setDrawColor(...GREEN).setLineWidth(0.6).line(MARGIN, 27, width - MARGIN, 27);

  doc.setFont("helvetica", "bold").setFontSize(13).setTextColor(...INK).text(latin(r.title), MARGIN, 36);
  doc.setFont("helvetica", "normal").setFontSize(9).setTextColor(...MUTED);
  const filterLines: string[] = doc.splitTextToSize(latin(r.filters.length ? `Filter: ${r.filters.join("; ")}` : "Semua data"), inner);
  doc.text(filterLines, MARGIN, 41.5);
  let y = 41.5 + filterLines.length * 4;

  // ringkasan
  const gap = 4;
  const box = (inner - gap * (r.summary.length - 1)) / r.summary.length;
  r.summary.forEach((s, i) => {
    const x = MARGIN + i * (box + gap);
    doc.setFillColor(...SOFT).setDrawColor(...LINE).setLineWidth(0.2).roundedRect(x, y, box, 16, 1.5, 1.5, "FD");
    doc.setFont("helvetica", "normal").setFontSize(8).setTextColor(...MUTED).text(latin(s.label), x + 4, y + 5.5);
    doc.setFont("helvetica", "bold").setFontSize(12).setTextColor(...INK).text(latin(s.value), x + 4, y + 12);
  });
  y += 22;

  autoTable(doc, {
    startY: y,
    margin: { left: MARGIN, right: MARGIN, top: 14, bottom: 18 },
    head: [r.columns.map((c) => c.label)],
    body: r.rows.length
      ? r.rows.map((row) => row.map(latin))
      : [[{ content: r.empty, colSpan: r.columns.length, styles: { halign: "center", textColor: MUTED, cellPadding: 8 } }]],
    foot: r.total && r.rows.length ? [r.total.map(latin)] : undefined,
    showFoot: "lastPage",
    rowPageBreak: "avoid",
    theme: "plain",
    styles: { font: "helvetica", fontSize: 8.5, textColor: INK, cellPadding: { vertical: 2.4, horizontal: 2 }, lineColor: LINE, overflow: "linebreak", valign: "top" },
    headStyles: { fillColor: GREEN, textColor: 255, fontStyle: "bold", valign: "middle" },
    bodyStyles: { lineWidth: { bottom: 0.2 } },
    alternateRowStyles: { fillColor: [250, 251, 249] },
    footStyles: { fillColor: SOFT, fontStyle: "bold" },
    columnStyles: Object.fromEntries(r.columns.map((c, i) => [i, { cellWidth: c.width ?? "auto" }])),
    didParseCell: ({ cell, column }) => {
      if (r.columns[column.index]?.align && cell.colSpan === 1) cell.styles.halign = "right";
    },
  });

  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setDrawColor(...LINE).setLineWidth(0.2).line(MARGIN, height - 13, width - MARGIN, height - 13);
    doc.setFont("helvetica", "normal").setFontSize(8).setTextColor(...MUTED);
    doc.text(latin(`AgroSawit | ${r.title}`), MARGIN, height - 8.5);
    doc.text(`Halaman ${i} dari ${pages}`, width - MARGIN, height - 8.5, { align: "right" });
  }
  return doc.output("arraybuffer");
}

export function pdfResponse(name: string, body: ArrayBuffer) {
  return new Response(body, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${name}-${isoDate(new Date())}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
