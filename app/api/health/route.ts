import { NextResponse } from "next/server";
import { supabaseConfigured } from "@/lib/supabase/server";

/** Liveness endpoint used by CI / the deployment checklist. */
export async function GET() {
  return NextResponse.json({ status: "ok", supabase: supabaseConfigured });
}
