import Link from "next/link";
import { getDict } from "@/lib/i18n";
import { signOut } from "@/app/actions";
import MobileMenu from "./MobileMenu";
import LanguageSwitch from "./LanguageSwitch";
import ThemeToggle from "./ThemeToggle";

/** Fixed header: brand, primary links, language and theme switches, auth actions. */
export default function SiteHeader({
  lang,
  loggedIn,
  t,
  appName,
  themeToggleLabel,
}: {
  lang: "ar" | "en";
  loggedIn: boolean;
  t: Awaited<ReturnType<typeof getDict>>["t"]["nav"];
  appName: string;
  themeToggleLabel: string;
}) {
  const links = [
    { href: "/#features", label: t.features },
    { href: "/#how", label: t.how },
    { href: "/help", label: t.help },
  ];
  const appLinks = loggedIn
    ? [
        { href: "/dashboard", label: t.dashboard },
        { href: "/projects", label: t.projects },
        { href: "/settings", label: t.settings },
      ]
    : [];

  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-paper/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        {/* Brand: four rising bars (the JADWA mark) + one wordmark, no duplication. */}
        <Link href="/" className="flex items-center gap-2.5" aria-label={appName}>
          <svg aria-hidden width="26" height="26" viewBox="0 0 24 24">
            <rect x="1" y="12" width="4" height="11" rx="1" fill="#0f5546" />
            <rect x="7" y="8" width="4" height="15" rx="1" fill="#0e7c66" />
            <rect x="13" y="4" width="4" height="19" rx="1" fill="#c9a227" />
            <circle cx="20.5" cy="2.5" r="2.5" fill="#0e7c66" />
          </svg>
          <span className="text-lg font-bold tracking-[0.18em] text-deep">JADWA</span>
        </Link>

        {/* Desktop navigation */}
        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="rounded-lg px-3 py-2 text-sm font-medium text-muted transition hover:bg-emerald-soft hover:text-emerald-strong">
              {l.label}
            </Link>
          ))}
          {appLinks.map((l) => (
            <Link key={l.href} href={l.href} className="rounded-lg px-3 py-2 text-sm font-medium text-emerald-strong transition hover:bg-emerald-soft">
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <LanguageSwitch lang={lang} />
          <ThemeToggle label={themeToggleLabel} />
          {loggedIn ? (
            <form action={signOut}>
              <button className="btn-secondary !px-3 !py-1.5 text-sm">{t.logout}</button>
            </form>
          ) : (
            <div className="hidden items-center gap-2 md:flex">
              <Link href="/login" className="btn-secondary !px-3 !py-1.5 text-sm">
                {t.login}
              </Link>
              <Link href="/register" className="btn !px-3 !py-1.5 text-sm">
                {t.register}
              </Link>
            </div>
          )}
          {/* Mobile menu button */}
          <MobileMenu links={links} appLinks={appLinks} loggedIn={loggedIn} loginLabel={t.login} registerLabel={t.register} menuLabel={t.menu} />
        </div>
      </div>
    </header>
  );
}
