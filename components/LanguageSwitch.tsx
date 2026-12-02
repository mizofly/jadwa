import { setLanguage } from "@/app/actions";

/** Switches the interface language (cookie) and re-renders every page RTL/LTR. */
export default function LanguageSwitch({ lang }: { lang: "ar" | "en" }) {
  return (
    <form action={setLanguage}>
      <input type="hidden" name="lang" value={lang === "ar" ? "en" : "ar"} />
      <button
        aria-label={lang === "ar" ? "Switch language" : "تبديل اللغة"}
        className="rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs font-bold text-deep transition hover:border-emerald hover:text-emerald-strong"
      >
        {lang === "ar" ? "EN" : "عربي"}
      </button>
    </form>
  );
}
