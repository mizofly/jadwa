import { notFound } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { loadAnalysis, buildReport } from "@/lib/report";
import { uuidSchema } from "@/lib/validation";

/**
 * PDF download route. Ownership is enforced by Supabase Row Level Security
 * (the query runs as the logged-in user), and the PDF itself is built by a
 * pure function with no network or database access.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) notFound();
  const { supabase } = await requireUser();
  const analysis = await loadAnalysis(supabase, id);
  if (!analysis) notFound();

  const bytes = await buildReport(analysis);
  const filename = `jadwa-report-${analysis.project.name.replace(/[^\w\u0600-\u06FF]+/g, "-").slice(0, 40)}-${analysis.id.slice(0, 8)}.pdf`;
  return new Response(bytes as unknown as BodyInit, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="jadwa-report.pdf"; filename*=UTF-8''${encodeURIComponent(filename)}`,
      "Cache-Control": "no-store",
    },
  });
}
