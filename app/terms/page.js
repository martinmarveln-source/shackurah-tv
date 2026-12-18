import Link from 'next/link';

export const metadata = {
  title: 'Terms of Use - Shackurah TV',
  description: 'Terms of Use for Shackurah TV.',
};

export default function TermsPage() {
  return (
    <main className="mx-auto min-h-screen max-w-3xl bg-ink px-4 py-8 text-white sm:px-6">
      <Link
        href="/"
        className="mb-6 inline-flex items-center gap-2 rounded-full border border-line bg-panel px-4 py-1.5 text-xs font-semibold text-white/85 transition hover:border-accent hover:text-white"
      >
        ← Back to Shackurah TV
      </Link>

      <div className="rounded-2xl border border-line bg-panel p-6 shadow-xl sm:p-8">
        <h1 className="text-2xl font-extrabold text-white sm:text-3xl">Terms of Use</h1>
        <p className="mt-2 text-xs text-white/50">Last updated: December 2026</p>

        <div className="mt-6 space-y-4 text-sm leading-relaxed text-white/80">
          <p>
            Shackurah TV is for entertainment and educational purposes only. We do not host content
            on our servers.
          </p>
          <p>
            Users are solely responsible for ensuring that accessing any third-party stream or
            broadcast is legal in their country or jurisdiction.
          </p>
          <p>
            We may remove, hide, or block any channel or external link on request without prior
            notice.
          </p>
          <p>
            <strong>No Warranty:</strong> All streams and links are provided &ldquo;as is&rdquo;
            without warranty of any kind. Streams may break, buffer, change, or become unavailable at
            any time. Use at your own risk.
          </p>
        </div>
      </div>
    </main>
  );
}
