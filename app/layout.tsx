import Link from "next/link";
import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Arabic } from "next/font/google";
import "./globals.css";
import { getDict } from "@/lib/i18n";
import { createClient, supabaseConfigured } from "@/lib/supabase/server";
import SiteHeader from "@/components/SiteHeader";
import ServiceWorker from "@/components/ServiceWorker";

// One font family that supports both Latin and Arabic script.
const plex = IBM_Plex_Sans_Arabic({ subsets: ["arabic", "latin"], weight: ["400", "500", "600", "700"], variable: "--font-plex" });

export const metadata: Metadata = {
  title: { default: "جَدوى — تحليل جدوى المشاريع الصغيرة", template: "%s · جَدوى" },
  description: "حوّل افتراضات مشروعك الصغير إلى أرقام قرار: نقطة التعادل، الاسترداد، الحساسية وتقرير جدوى PDF.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icons/icon.svg", apple: "/icons/icon-192.png" },
};

export const viewport: Viewport = { themeColor: "#0a3d32" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { lang, t } = await getDict();
  let loggedIn = false;
  if (supabaseConfigured) {
    const { data } = await (await createClient()).auth.getUser();
    loggedIn = Boolean(data.user);
  }

  return (
    <html lang={lang} dir={lang === "ar" ? "rtl" : "ltr"} className={plex.variable} suppressHydrationWarning>
      <body className="flex min-h-screen flex-col antialiased">
        {/*
          Two classes before first paint, in one tiny script:
          1. "js": marks that JavaScript is running, so the scroll-reveal CSS
             may hide sections (without it every section stays visible).
          2. "dark": the night theme. Stored choice wins; first visit starts
             dark — the emerald-and-gold night look is JADWA's signature.
          Running before paint is what prevents a light flash on load.
        */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if((localStorage.getItem('jadwa-theme')||'dark')==='dark')document.documentElement.classList.add('dark')}catch(e){document.documentElement.classList.add('dark')};document.documentElement.classList.add('js')`,
          }}
        />
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:start-2 focus:z-50 focus:rounded focus:bg-panel focus:p-2 focus:text-white">
          {lang === "ar" ? "تخطَّ إلى المحتوى" : "Skip to content"}
        </a>
        <SiteHeader lang={lang} loggedIn={loggedIn} t={t.nav} appName={t.appName} themeToggleLabel={t.nav.themeToggle} />
        <main id="main" className="flex-1">{children}</main>
        <footer className="border-t border-line bg-panel text-white/85">
          <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-start sm:justify-between sm:px-6">
            <div className="max-w-sm space-y-2">
              <p className="text-lg font-bold text-white">
                {t.appName} <span className="text-sm font-normal tracking-[0.3em] text-[#8fd6c6]">JADWA</span>
              </p>
              <p className="text-sm text-white/70">{t.footer}</p>
            </div>
            <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
              <li><Link className="hover:text-[#e7c96a]" href="/#features">{t.nav.features}</Link></li>
              <li><Link className="hover:text-[#e7c96a]" href="/#how">{t.nav.how}</Link></li>
              <li><Link className="hover:text-[#e7c96a]" href="/help">{t.nav.help}</Link></li>
              <li><Link className="hover:text-[#e7c96a]" href="/#about">{t.nav.about}</Link></li>
              <li><Link className="hover:text-[#e7c96a]" href="/login">{t.nav.login}</Link></li>
            </ul>
          </div>
        </footer>
        <ServiceWorker />
      </body>
    </html>
  );
}
