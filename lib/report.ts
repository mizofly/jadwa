/**
 * Loading an analysis with its findings, and generating the PDF report.
 *
 * loadAnalysis: (supabase client, analysis id) → analysis + project, or null.
 *               Used by the results page and the report route.
 * buildReport:  (loaded analysis) → PDF bytes. Pure function (no network or
 *               database), unit-tested.
 *
 * Report layout (A4): cover · contents · executive summary (score gauge, KPIs,
 * priorities) · results overview (projection + sensitivity) · detailed findings
 * · methodology and limitations. Every content page has a frame, header, footer
 * and "Page x of y". All charts are drawn with simple pdf-lib shapes.
 *
 * pdf-lib was chosen because it is pure JavaScript (no headless browser), which
 * runs fine on Vercel's serverless functions. Its standard fonts only support
 * Latin text, so reports print the English side of the bilingual findings —
 * the same documented trade-off as the graduation reference project
 * (docs/decisions.md).
 */
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage, type RGB } from "pdf-lib";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Severity } from "./scoring";
import type { Finding } from "./findings";
import type { AnalysisInputs, AnalysisMetrics } from "./engine";
import { sensitivityGrid } from "./engine";

export interface LoadedAnalysis {
  id: string;
  label: string | null;
  created_at: string;
  score: number;
  grade: string;
  issues: number;
  inputs: AnalysisInputs;
  metrics: AnalysisMetrics;
  findings: Finding[];
  project: { id: string; name: string; category: string; currency: string };
}

export async function loadAnalysis(supabase: SupabaseClient, id: string): Promise<LoadedAnalysis | null> {
  // RLS ensures only the owner's analysis (and its project) can be returned.
  const { data } = await supabase
    .from("analyses")
    .select("id, label, created_at, inputs, metrics, findings, score, grade, issues, project:projects(id, name, category, currency)")
    .eq("id", id)
    .single();
  return (data as unknown as LoadedAnalysis) ?? null;
}

// ---------------------------------------------------------------------------
// Design tokens (same brand colours as the website: paper, emerald, gold).
// ---------------------------------------------------------------------------
const hex = (h: string): RGB => rgb(parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255);
const C = {
  deep: hex("#0a3d32"),
  deep2: hex("#0f5546"),
  emerald: hex("#0e7c66"),
  gold: hex("#c9a227"),
  goldSoft: hex("#faf3df"),
  ink: hex("#1d2a24"),
  muted: hex("#5c6f66"),
  line: hex("#d9e3dd"),
  soft: hex("#f2f7f4"),
  white: rgb(1, 1, 1),
  ok: hex("#2e7d32"),
  red: hex("#b3392e"),
  redSoft: hex("#fdeeec"),
};
const SEV_COLOR: Record<Severity, RGB> = {
  critical: hex("#a02218"),
  high: hex("#c15a1b"),
  medium: hex("#b97a0f"),
  low: hex("#3b7ea1"),
  info: hex("#78909c"),
};

const W = 595; // A4 width in points
const H = 842; // A4 height
const M = 48; // page margin
const CONTENT_W = W - M * 2;

// Standard PDF fonts use WinAnsi encoding; replace anything else so drawing never fails.
function clean(text: string): string {
  return text.replace(/→/g, "->").replace(/[—–]/g, "-").replace(/[^\x20-\x7E\xA0-\xFF]/g, "?");
}

function wrap(text: string, font: PDFFont, size: number, width: number): string[] {
  const lines: string[] = [];
  for (const paragraph of clean(text).split("\n")) {
    let line = "";
    for (const word of paragraph.split(/\s+/)) {
      const next = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(next, size) > width && line) {
        lines.push(line);
        line = word;
      } else {
        line = next;
      }
    }
    lines.push(line);
  }
  return lines;
}

const formatDate = (iso: string | null) => (iso ? new Date(iso).toISOString().replace("T", " ").slice(0, 16) + " UTC" : "-");

/** Money / number text for the PDF (Latin digits). */
const n = (x: number) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(x);
const money = (a: LoadedAnalysis) => (x: number | null) => (x === null || !Number.isFinite(x) ? "-" : `${a.project.currency} ${n(x)}`);
const pct = (x: number | null) => (x === null || !Number.isFinite(x) ? "-" : `${(x * 100).toFixed(1)}%`);

export async function buildReport(a: LoadedAnalysis): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.setTitle(clean(`JADWA Feasibility Report - ${a.project.name}`));
  pdf.setAuthor("JADWA");
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const mono = await pdf.embedFont(StandardFonts.Courier);

  const f = money(a);
  const warnings = a.findings.filter((x) => x.status === "alert" || x.status === "watch");
  const goods = a.findings.filter((x) => x.status === "good");
  const count = (sev: Severity) => warnings.filter((x) => x.severity === sev).length;
  const m = a.metrics;
  const i = a.inputs;

  // Small drawing helpers (y is measured from the bottom in PDF).
  const text = (page: PDFPage, s: string, x: number, y: number, size = 10, fo: PDFFont = font, color: RGB = C.ink) =>
    page.drawText(clean(s), { x, y, size, font: fo, color });
  const textRight = (page: PDFPage, s: string, right: number, y: number, size = 10, fo: PDFFont = font, color: RGB = C.ink) =>
    text(page, s, right - fo.widthOfTextAtSize(clean(s), size), y, size, fo, color);
  const textCenter = (page: PDFPage, s: string, cx: number, y: number, size = 10, fo: PDFFont = font, color: RGB = C.ink) =>
    text(page, s, cx - fo.widthOfTextAtSize(clean(s), size) / 2, y, size, fo, color);
  const box = (page: PDFPage, x: number, y: number, w: number, h: number, color: RGB, border?: RGB) =>
    page.drawRectangle({ x, y, width: w, height: h, color, borderColor: border, borderWidth: border ? 0.75 : 0 });
  const pill = (page: PDFPage, s: string, x: number, y: number, color: RGB, textColor: RGB = C.white) => {
    const w = bold.widthOfTextAtSize(clean(s), 7.5) + 12;
    box(page, x, y - 3, w, 13, color);
    text(page, s, x + 6, y + 0.5, 7.5, bold, textColor);
    return w;
  };

  // ---------------- Page frame for content pages ----------------
  const contentPages: PDFPage[] = [];
  const newPage = (section: string) => {
    const page = pdf.addPage([W, H]);
    contentPages.push(page);
    // thin brand frame
    page.drawRectangle({ x: 20, y: 20, width: W - 40, height: H - 40, borderColor: C.line, borderWidth: 0.75 });
    // header band
    box(page, 20, H - 62, W - 40, 42, C.deep);
    box(page, 20, H - 64, W - 40, 2, C.gold);
    text(page, "JADWA", M - 6, H - 40, 12, bold, C.white);
    text(page, "Feasibility Assessment", M - 6, H - 52, 7.5, font, hex("#8fd6c6"));
    textRight(page, section.toUpperCase(), W - M, H - 46, 8, bold, C.white);
    // footer
    page.drawLine({ start: { x: M, y: 46 }, end: { x: W - M, y: 46 }, thickness: 0.5, color: C.line });
    text(page, `CONFIDENTIAL  |  ${clean(a.project.name)}  |  Run ${a.id.slice(0, 8)}`, M, 34, 7, font, C.muted);
    return page;
  };

  const sectionTitle = (page: PDFPage, title: string, y: number, subtitle?: string) => {
    box(page, M, y - 4, 4, 22, C.gold);
    text(page, title, M + 12, y, 18, bold, C.deep);
    if (subtitle) {
      let yy = y - 20;
      for (const l of wrap(subtitle, font, 9, CONTENT_W)) {
        text(page, l, M, yy, 9, font, C.muted);
        yy -= 12;
      }
      return yy - 8;
    }
    return y - 30;
  };

  // ======================= 1. COVER =======================
  const cover = pdf.addPage([W, H]);
  box(cover, 0, 0, W, H, C.deep);
  box(cover, 0, H - 8, W, 8, C.gold);
  // decorative rising bars (the JADWA mark)
  const bx = M;
  [26, 44, 62, 80].forEach((h, idx) => {
    box(cover, bx + idx * 24, H - 150 - h, 16, h, idx === 3 ? C.gold : C.deep2);
  });
  text(cover, "JADWA", M, H - 200, 44, bold, C.white);
  text(cover, "FEASIBILITY", M, H - 306, 30, bold, C.white);
  text(cover, "ASSESSMENT REPORT", M, H - 342, 30, bold, hex("#e7c96a"));
  box(cover, M, H - 366, 80, 3, C.gold);

  const coverRows: [string, string][] = [
    ["Project", a.project.name],
    ["Category", a.project.category],
    ["Run label", a.label ?? "(none)"],
    ["Currency", a.project.currency],
    ["Analysis date", formatDate(a.created_at)],
    ["Report date", formatDate(new Date().toISOString())],
  ];
  let cy = H - 414;
  for (const [k, v] of coverRows) {
    text(cover, k.toUpperCase(), M, cy, 8, bold, hex("#e7c96a"));
    text(cover, v.length > 70 ? v.slice(0, 70) + "..." : v, M + 100, cy, 10, font, C.white);
    cy -= 22;
  }
  // score badge on the cover
  box(cover, W - M - 150, H - 470, 150, 70, C.deep2, C.gold);
  text(cover, "FEASIBILITY SCORE", W - M - 138, H - 420, 8, bold, hex("#e7c96a"));
  text(cover, `${a.score}`, W - M - 138, H - 455, 30, bold, C.white);
  text(cover, `/100  Grade ${a.grade}`, W - M - 138 + bold.widthOfTextAtSize(`${a.score}`, 30) + 6, H - 455, 10, font, hex("#8fd6c6"));
  box(cover, M, 70, CONTENT_W, 0.75, C.deep2);
  text(cover, "CONFIDENTIAL", M, 52, 9, bold, hex("#e7c96a"));
  text(cover, "Prepared by JADWA - Computer-Program Diploma graduation project. For the project owner only.", M, 38, 8, font, hex("#9fc4b8"));

  // ======================= 2. CONTENTS (filled at the end) =======================
  const tocPage = newPage("Contents");
  const sections: { title: string; page: number }[] = [];
  const startSection = (title: string) => {
    const page = newPage(title);
    sections.push({ title, page: pdf.getPageCount() });
    return page;
  };

  // ======================= 3. EXECUTIVE SUMMARY =======================
  let page = startSection("Executive summary");
  let y = sectionTitle(
    page,
    "Executive Summary",
    H - 110,
    "This report turns the saved business assumptions into financial metrics, findings with evidence, and one 0-100 feasibility score.",
  );

  // --- Score gauge (semicircle) ---
  const gx = M + 110;
  const gy = y - 130;
  const r = 85;
  const arc = (from: number, to: number, color: RGB, width: number) => {
    // draw the arc as many short line segments (simple and reliable)
    const steps = 40;
    for (let s = 0; s < steps; s++) {
      const a1 = Math.PI - (from + ((to - from) * s) / steps) * Math.PI;
      const a2 = Math.PI - (from + ((to - from) * (s + 1)) / steps) * Math.PI;
      page.drawLine({
        start: { x: gx + r * Math.cos(a1), y: gy + r * Math.sin(a1) },
        end: { x: gx + r * Math.cos(a2), y: gy + r * Math.sin(a2) },
        thickness: width,
        color,
      });
    }
  };
  arc(0, 1, C.soft, 16);
  arc(0, 0.5, hex("#f7d9d5"), 16);
  arc(0.5, 0.65, hex("#fbeed0"), 16);
  arc(0.65, 0.9, hex("#d8efe4"), 16);
  arc(0.9, 1, hex("#bfe6d4"), 16);
  const scoreColor = a.score >= 80 ? C.ok : a.score >= 65 ? hex("#b97a0f") : a.score >= 50 ? hex("#c15a1b") : C.red;
  arc(0, a.score / 100, scoreColor, 9);
  // needle
  const na = Math.PI - (a.score / 100) * Math.PI;
  page.drawLine({ start: { x: gx, y: gy }, end: { x: gx + (r - 22) * Math.cos(na), y: gy + (r - 22) * Math.sin(na) }, thickness: 2.5, color: C.deep });
  page.drawCircle({ x: gx, y: gy, size: 6, color: C.deep });
  textCenter(page, `${a.score}`, gx, gy - 34, 30, bold, C.deep);
  textCenter(page, `Grade ${a.grade} - ${a.score >= 90 ? "Low failure risk" : a.score >= 65 ? "Limited safety margin" : "High failure risk"}`, gx, gy - 50, 10, bold, scoreColor);
  text(page, "0", gx - r - 4, gy - 14, 7, font, C.muted);
  textRight(page, "100", gx + r + 6, gy - 14, 7, font, C.muted);

  // --- KPI tiles ---
  const kx = M + 250;
  const kpis: [string, string][] = [
    ["BREAKEVEN / MONTH", m.breakeven_units === null ? "unreachable" : `${n(m.breakeven_units)} units`],
    ["MONTH-1 PROFIT", f(m.monthly_profit)],
    ["PAYBACK", m.payback_months === null ? "beyond horizon" : `${n(m.payback_months)} months`],
    ["CONTRIBUTION / UNIT", f(m.unit_contribution)],
    ["HORIZON ROI", m.roi_horizon === null ? "-" : `${n(m.roi_horizon)}x`],
    ["SAFETY MARGIN", pct(m.safety_margin)],
  ];
  kpis.slice(0, 4).forEach(([name, value], idx) => {
    const x = kx + (idx % 2) * 125;
    const ty = y - 60 - Math.floor(idx / 2) * 72;
    box(page, x, ty, 115, 62, C.soft);
    box(page, x, ty, 3, 62, C.emerald);
    text(page, value.length > 16 ? value.slice(0, 16) : value, x + 14, ty + 26, idx % 2 === 0 ? 13 : 13, bold, C.deep);
    text(page, name, x + 14, ty + 10, 7, bold, C.muted);
  });
  kpis.slice(4).forEach(([name, value], idx) => {
    const x = kx + 125 + (idx % 1) * 125;
    const ty = y - 60 - (1 + Math.floor(idx / 1)) * 72 - 72;
    box(page, x, ty, 115, 62, C.soft);
    box(page, x, ty, 3, 62, C.gold);
    text(page, value.length > 16 ? value.slice(0, 16) : value, x + 14, ty + 26, 13, bold, C.deep);
    text(page, name, x + 14, ty + 10, 7, bold, C.muted);
  });
  y -= 210;

  // --- Severity strip ---
  text(page, "WARNINGS BY SEVERITY", M, y, 8, bold, C.muted);
  y -= 14;
  const sevs: Severity[] = ["critical", "high", "medium", "low"];
  const tileW = (CONTENT_W - 18) / 4;
  sevs.forEach((sev, idx) => {
    const x = M + idx * (tileW + 6);
    box(page, x, y - 40, tileW, 40, SEV_COLOR[sev]);
    text(page, `${count(sev)}`, x + 12, y - 27, 18, bold, C.white);
    textRight(page, sev.toUpperCase(), x + tileW - 10, y - 24, 8, bold, C.white);
  });
  y -= 64;

  // --- Narrative ---
  const narrative =
    `The analysis of "${a.project.name}" performed ${a.findings.length} checks and produced ${warnings.length} warning(s): ` +
    `${count("critical")} critical, ${count("high")} high, ${count("medium")} medium and ${count("low")} low severity. ` +
    (m.breakeven_units === null
      ? "The breakeven point cannot be reached with these numbers: the price does not leave a positive contribution per unit."
      : `The business covers its fixed costs at ${n(m.breakeven_units)} units per month, against ${n(i.units_per_month)} expected (${pct(m.breakeven_ratio)} of the plan). `) +
    (warnings.length === 0
      ? "No blocking warnings were detected by these checks."
      : `The first item to address is "${warnings[0].title.en}".`);
  text(page, "ASSESSMENT OVERVIEW", M, y, 8, bold, C.muted);
  y -= 16;
  for (const l of wrap(narrative, font, 10, CONTENT_W)) {
    text(page, l, M, y, 10);
    y -= 14;
  }
  y -= 14;

  // --- Priority actions table ---
  if (warnings.length > 0) {
    text(page, "PRIORITY ACTIONS", M, y, 8, bold, C.muted);
    y -= 10;
    box(page, M, y - 18, CONTENT_W, 18, C.deep);
    text(page, "#", M + 8, y - 12, 8, bold, C.white);
    text(page, "SEVERITY", M + 26, y - 12, 8, bold, C.white);
    text(page, "ISSUE", M + 100, y - 12, 8, bold, C.white);
    y -= 18;
    warnings.slice(0, 6).forEach((w, idx) => {
      box(page, M, y - 20, CONTENT_W, 20, idx % 2 ? C.white : C.soft);
      text(page, `${idx + 1}`, M + 8, y - 13, 9, bold, C.deep);
      pill(page, w.severity.toUpperCase(), M + 26, y - 13, SEV_COLOR[w.severity]);
      const t = wrap(w.title.en, font, 9, CONTENT_W - 110)[0];
      text(page, t, M + 100, y - 13, 9);
      y -= 20;
    });
  }

  // ======================= 4. RESULTS OVERVIEW =======================
  page = startSection("Results overview");
  y = sectionTitle(page, "Results Overview", H - 110, "Cumulative profit projection, the breakeven point, and what happens to the first-month profit when price or demand shifts.");

  // --- Chart A: cumulative profit line with investment + breakeven markers ---
  text(page, `CUMULATIVE PROFIT OVER ${i.months} MONTHS`, M, y, 8, bold, C.muted);
  const ch = 150;
  const top = y - 12;
  box(page, M, top - ch, CONTENT_W, ch, C.soft);
  const series = m.series;
  const yMin = Math.min(0, ...series.map((p) => p.cumulative));
  const yMax = Math.max(i.initial_investment, ...series.map((p) => p.cumulative), 1);
  const px = (idx: number) => M + 34 + (idx * (CONTENT_W - 54)) / (series.length - 1);
  const py = (v: number) => top - ch + 18 + ((ch - 36) * (v - yMin)) / (yMax - yMin || 1);
  for (let g = 0; g <= 4; g++) {
    const gy2 = top - ch + 18 + ((ch - 36) * g) / 4;
    page.drawLine({ start: { x: M + 24, y: gy2 }, end: { x: M + CONTENT_W - 14, y: gy2 }, thickness: 0.4, color: C.line });
    textRight(page, n(yMin + ((yMax - yMin) * g) / 4), M + 22, gy2 - 3, 7, font, C.muted);
  }
  // zero line (solid) and investment line (gold)
  if (yMin < 0) page.drawLine({ start: { x: M + 34, y: py(0) }, end: { x: M + CONTENT_W - 14, y: py(0) }, thickness: 1, color: C.muted });
  if (i.initial_investment > 0) {
    page.drawLine({ start: { x: M + 34, y: py(i.initial_investment) }, end: { x: M + CONTENT_W - 14, y: py(i.initial_investment) }, thickness: 1.5, color: C.gold, dashArray: [4, 3] });
    text(page, "investment", M + CONTENT_W - 74, py(i.initial_investment) + 3, 7, bold, C.gold);
  }
  for (let s = 1; s < series.length; s++) {
    page.drawLine({ start: { x: px(s - 1), y: py(series[s - 1].cumulative) }, end: { x: px(s), y: py(series[s].cumulative) }, thickness: 2, color: C.emerald });
  }
  page.drawCircle({ x: px(series.length - 1), y: py(series[series.length - 1].cumulative), size: 3.5, color: C.deep });
  textCenter(page, `${n(series[series.length - 1].cumulative)}`, px(series.length - 1), py(series[series.length - 1].cumulative) + 8, 8, bold, C.deep);
  [0, 5, 11, 17, series.length - 1].forEach((idx) => {
    textCenter(page, `${series[idx].month}`, px(idx), top - ch + 6, 7, font, C.muted);
  });
  y -= ch + 26;

  // --- Chart B: sensitivity heat table ---
  text(page, "SENSITIVITY: MONTH-1 PROFIT WHEN PRICE (ROWS) OR DEMAND (COLUMNS) SHIFTS", M, y, 8, bold, C.muted);
  y -= 12;
  const grid = sensitivityGrid(i);
  const cellW = (CONTENT_W - 90) / 5;
  text(page, "price \\ demand", M + 4, y - 4, 7, bold, C.muted);
  grid.deltas.forEach((du, c) => {
    textCenter(page, `${du > 0 ? "+" : ""}${du}%`, M + 90 + c * cellW + cellW / 2, y - 4, 8, bold, C.deep);
  });
  y -= 10;
  grid.deltas.forEach((dp, rIdx) => {
    const rh = 22;
    grid.deltas.forEach((du, cIdx) => {
      const cell = grid.cells[rIdx * 5 + cIdx];
      const heat = cell.profit >= 0 ? hex("#dcefe4") : hex("#f6ded9");
      box(page, M + 90 + cIdx * cellW, y - rh + 4, cellW - 2, rh - 2, heat);
      textCenter(page, n(cell.profit), M + 90 + cIdx * cellW + (cellW - 2) / 2, y - rh + 10, 8, bold, cell.profit >= 0 ? C.deep : C.red);
    });
    text(page, `${dp > 0 ? "+" : ""}${dp}%`, M + 30, y - rh + 10, 9, bold, C.deep);
    y -= rh;
  });
  y -= 16;

  // --- Assumptions recap ---
  text(page, "ASSUMPTIONS USED", M, y, 8, bold, C.muted);
  y -= 14;
  const assumptionRows: [string, string][] = [
    ["Selling price", f(i.price)],
    ["Variable cost / unit", f(i.variable_cost)],
    ["Selling fees", `${n(i.fees_pct)}% of price`],
    ["Fixed costs / month", f(i.fixed_costs)],
    ["Initial investment", f(i.initial_investment)],
    ["Month-1 volume", `${n(i.units_per_month)} units`],
    ["Monthly demand change", `${n(i.growth_pct)}%`],
    ["Capacity", i.capacity === null ? "unlimited" : `${n(i.capacity)} units / month`],
  ];
  const half = Math.ceil(assumptionRows.length / 2);
  assumptionRows.forEach(([k, v], idx) => {
    const col = idx < half ? 0 : 1;
    const row = idx % half;
    const x = M + col * (CONTENT_W / 2 + 8);
    const yy = y - row * 16;
    text(page, k, x, yy, 8.5, font, C.muted);
    textRight(page, v, x + CONTENT_W / 2 - 16, yy, 8.5, bold, C.ink);
  });
  y -= half * 16 + 10;

  // ======================= 5. DETAILED FINDINGS =======================
  page = startSection("Detailed findings");
  y = sectionTitle(page, "Detailed Findings", H - 110, "Every check is listed, alerts first, then watch items, then healthy checks. Evidence shows the numbers that triggered each finding.");
  const cardPad = 12;
  const innerW = CONTENT_W - cardPad * 2 - 6;
  let num = 0;
  const order: Finding[] = [...warnings, ...goods, ...a.findings.filter((x) => x.status === "note")];
  for (const finding of order) {
    num++;
    const desc = wrap(finding.description.en, font, 9, innerW);
    const ev = wrap(`Evidence: ${finding.evidence.en}`, mono, 7.5, innerW - 12);
    const fix = wrap(`Recommendation: ${finding.recommendation.en}`, font, 9, innerW);
    const cardH = 34 + desc.length * 12 + 12 + ev.length * 10 + 10 + fix.length * 12 + 10;
    if (y - cardH < 60) {
      page = newPage("Detailed findings");
      y = H - 100;
    }
    const cardTop = y;
    box(page, M, cardTop - cardH, CONTENT_W, cardH, C.white, C.line);
    box(page, M, cardTop - cardH, 5, cardH, SEV_COLOR[finding.severity]);
    let yy = cardTop - 18;
    const x0 = M + cardPad + 6;
    text(page, `${num}. ${wrap(finding.title.en, bold, 11, innerW - 150)[0]}`, x0, yy, 11, bold, C.deep);
    let rpx = W - M - cardPad;
    for (const [label, color] of [
      [finding.status.toUpperCase(), finding.status === "good" ? C.ok : finding.status === "alert" ? C.red : hex("#b97a0f")],
    ] as [string, RGB][]) {
      const w = bold.widthOfTextAtSize(label, 7.5) + 12;
      rpx -= w;
      pill(page, label, rpx, yy, color);
      rpx -= 4;
    }
    yy -= 16;
    for (const l of desc) {
      text(page, l, x0, yy, 9, font, C.ink);
      yy -= 12;
    }
    yy -= 2;
    box(page, x0, yy - ev.length * 10 - 2, innerW, ev.length * 10 + 10, C.soft);
    for (const l of ev) {
      text(page, l, x0 + 6, yy - 4, 7.5, mono, C.deep2);
      yy -= 10;
    }
    yy -= 16;
    for (const l of fix) {
      text(page, l, x0, yy, 9, font, finding.status === "good" ? C.ok : C.emerald);
      yy -= 12;
    }
    text(page, finding.check_key, W - M - cardPad - font.widthOfTextAtSize(finding.check_key, 7), cardTop - cardH + 6, 7, font, C.muted);
    y = cardTop - cardH - 10;
  }

  // ======================= 6. METHODOLOGY & LIMITATIONS =======================
  page = startSection("Methodology");
  y = sectionTitle(page, "Methodology & Limitations", H - 110, "How the numbers were computed and what this analysis does not cover.");
  const steps = [
    "Unit contribution = price - variable cost - price x fees %.",
    "Monthly profit = units x unit contribution - fixed costs.",
    `Breakeven units = fixed costs / unit contribution = ${m.breakeven_units === null ? "unreachable" : n(m.breakeven_units)}.`,
    "Volume compounds at the assumed monthly change and is capped by capacity; payback is the first month whose cumulative profit covers the investment.",
    "The score starts at 100 and subtracts 35/20/10/4 points per critical/high/medium/low warning. Healthy checks subtract nothing.",
  ];
  steps.forEach((s, idx) => {
    page.drawCircle({ x: M + 9, y: y + 3, size: 9, color: C.emerald });
    textCenter(page, `${idx + 1}`, M + 9, y, 9, bold, C.white);
    let yy = y;
    for (const l of wrap(s, font, 9.5, CONTENT_W - 30)) {
      text(page, l, M + 28, yy, 9.5);
      yy -= 13;
    }
    y = yy - 8;
  });
  y -= 6;
  const LIMITATIONS = [
    "This is decision support from the entered assumptions; it is not accounting, tax or legal advice.",
    "Demand, prices and competitors are assumptions. The engine shows their consequences, it cannot predict the market.",
    "Taxes, payroll nuance, inventory timing and seasonal curves are out of scope of the model.",
    "Results are a snapshot: re-run the analysis whenever a number changes.",
    "A high score means the entered plan is internally coherent; it does not guarantee success.",
  ];
  box(page, M, y - (LIMITATIONS.length * 15 + 26), CONTENT_W, LIMITATIONS.length * 15 + 26, C.goldSoft, C.gold);
  text(page, "KNOWN LIMITATIONS", M + 12, y - 16, 8, bold, hex("#8a6100"));
  let ly = y - 32;
  for (const l of LIMITATIONS) {
    text(page, `-  ${l}`, M + 12, ly, 8.5);
    ly -= 15;
  }

  // ======================= Fill contents page + page numbers =======================
  let ty = sectionTitle(tocPage, "Contents", H - 110);
  ty -= 10;
  sections.forEach((s, idx) => {
    text(tocPage, `${String(idx + 1).padStart(2, "0")}`, M, ty, 14, bold, C.gold);
    text(tocPage, s.title, M + 34, ty, 13, bold, C.deep);
    const dotsStart = M + 40 + bold.widthOfTextAtSize(s.title, 13);
    for (let dx = dotsStart; dx < W - M - 30; dx += 6) tocPage.drawCircle({ x: dx, y: ty + 3, size: 0.6, color: C.line });
    textRight(tocPage, `${s.page}`, W - M, ty, 12, bold, C.deep);
    ty -= 34;
  });
  ty -= 10;
  box(tocPage, M, ty - 86, CONTENT_W, 86, C.soft);
  text(tocPage, "ABOUT THIS REPORT", M + 14, ty - 20, 8, bold, C.muted);
  let ay = ty - 38;
  for (const l of wrap(
    `Automated feasibility assessment of "${a.project.name}" generated by JADWA on ${formatDate(new Date().toISOString())}. The report contains only results stored in the JADWA database for run ${a.id}. Treat it as confidential: it describes the economics of your business idea.`,
    font,
    9,
    CONTENT_W - 28,
  )) {
    text(tocPage, l, M + 14, ay, 9);
    ay -= 12;
  }

  const totalPages = pdf.getPageCount();
  contentPages.forEach((p) => {
    const index = pdf.getPages().indexOf(p) + 1;
    textRight(p, `Page ${index} of ${totalPages}`, W - M, 34, 7.5, bold, C.deep);
  });

  return pdf.save();
}
