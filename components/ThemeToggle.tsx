"use client";

/**
 * Sun/moon theme switch. The .dark class itself is set on <html> before first
 * paint by the no-flash script in the root layout; this button only flips it
 * and remembers the choice in localStorage. The icon is chosen purely by CSS
 * (dark: variants), so server and client renders always agree.
 */
export default function ThemeToggle({ label }: { label: string }) {
  const toggle = () => {
    const root = document.documentElement;
    const dark = !root.classList.contains("dark");
    root.classList.toggle("dark", dark);
    try {
      localStorage.setItem("jadwa-theme", dark ? "dark" : "light");
    } catch {
      /* private mode: the class still flips for this visit */
    }
    /* Keep the browser chrome (address bar tint) in sync with the page. */
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", dark ? "#071310" : "#f4f6f2");
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      className="rounded-lg border border-line bg-surface p-2 text-muted transition hover:border-emerald hover:text-emerald-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
    >
      {/* Moon shows in light mode (click for night), sun shows in dark mode. */}
      <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="dark:hidden">
        <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
      </svg>
      <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="hidden dark:block">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
    </button>
  );
}
