import Link from "next/link";
import { getDict } from "@/lib/i18n";

export const metadata = { title: "الإعداد غير مكتمل" };

/** Shown instead of login/register when no Supabase project is connected. */
export default async function SetupPage() {
  const { t } = await getDict();
  return (
    <div className="mx-auto max-w-md">
      <div className="card space-y-4">
        <h1 className="text-xl font-bold text-deep">{t.ui.setupTitle}</h1>
        <p className="text-sm leading-relaxed text-muted">{t.ui.setupText}</p>
        <pre className="overflow-x-auto rounded-lg bg-panel p-3 text-xs text-[#8fd6c6]" dir="ltr">
{`NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SECRET_KEY=... (optional)`}
        </pre>
        <Link href="/" className="btn-secondary inline-flex">
          {t.nav.home}
        </Link>
      </div>
    </div>
  );
}
