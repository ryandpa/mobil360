export default function SalesFooter() {
  return (
    <footer className="border-t border-[var(--m360-soft-silver)] bg-[var(--m360-bg)] py-4">
      <div className="container flex flex-col items-center justify-between gap-2 text-[11px] text-[var(--m360-cool-grey)] sm:flex-row">
        <span>
          {"\u00A9"} {new Date().getFullYear()} MobilHub. Semua hak cipta dilindungi.
        </span>
        <a
          href="https://mobilhub.id"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 font-semibold text-[var(--m360-royal-purple)] hover:text-[var(--m360-electric-violet)]"
        >
          <span>Powered by</span>
          <img src="/img/logo-gradation-mobilhub.png" alt="MobilHub" className="h-5 w-auto" />
        </a>
      </div>
    </footer>
  );
}

