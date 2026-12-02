"use client";

import Link from "next/link";
import { useState } from "react";

/** Collapsible navigation for small screens; the button is only rendered under md. */
export default function MobileMenu({
  links,
  appLinks,
  loggedIn,
  loginLabel,
  registerLabel,
  menuLabel,
}: {
  links: { href: string; label: string }[];
  appLinks: { href: string; label: string }[];
  loggedIn: boolean;
  loginLabel: string;
  registerLabel: string;
  menuLabel: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="md:hidden">
      <button
        aria-expanded={open}
        aria-label={menuLabel}
        className="rounded-lg border border-line bg-surface p-2 text-deep"
        onClick={() => setOpen((v) => !v)}
      >
        <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
      </button>
      {open && (
        <nav
          aria-label="Mobile"
          className="absolute end-4 top-16 z-50 w-56 animate-pop rounded-xl border border-line bg-surface p-2 shadow-e3"
          onClick={() => setOpen(false)}
        >
          {[...links, ...appLinks].map((l) => (
            <Link key={l.href} href={l.href} className="block rounded-lg px-3 py-2.5 text-sm font-medium text-ink hover:bg-emerald-soft">
              {l.label}
            </Link>
          ))}
          {!loggedIn && (
            <Link href="/login" className="block rounded-lg px-3 py-2.5 text-sm font-semibold text-emerald-strong hover:bg-emerald-soft">
              {loginLabel} / {registerLabel}
            </Link>
          )}
        </nav>
      )}
    </div>
  );
}
