import Link from 'next/link';

export const metadata = {
  title: 'Contact - Shackurah TV',
  description: 'Contact Shackurah TV support or report a broken channel.',
};

export default function ContactPage() {
  return (
    <main className="mx-auto min-h-screen max-w-3xl bg-ink px-4 py-8 text-white sm:px-6">
      <Link
        href="/"
        className="mb-6 inline-flex items-center gap-2 rounded-full border border-line bg-panel px-4 py-1.5 text-xs font-semibold text-white/85 transition hover:border-accent hover:text-white"
      >
        ← Back to Shackurah TV
      </Link>

      <div className="rounded-2xl border border-line bg-panel p-6 shadow-xl sm:p-8">
        <h1 className="text-2xl font-extrabold text-white sm:text-3xl">Contact Shackurah TV</h1>
        <p className="mt-2 text-xs text-white/50">Domain: https://www.shackurahtv.name.ng</p>

        <div className="mt-6 space-y-5 text-sm leading-relaxed text-white/80">
          <div>
            <h2 className="text-base font-bold text-white">General Support</h2>
            <p className="mt-1">
              For general questions, feedback, or app support, email us at{' '}
              <a href="mailto:support@shackurahtv.name.ng" className="font-semibold text-accent hover:underline">
                support@shackurahtv.name.ng
              </a>
              .
            </p>
          </div>

          <div className="rounded-xl border border-line bg-ink/70 p-4">
            <h2 className="text-base font-bold text-white">Report a Broken Channel</h2>
            <p className="mt-1 text-white/75">
              You can tap the <strong>⚠️ Report Broken Channel</strong> button directly below any
              channel player to hide it immediately on your device, or email us with the channel name
              and country so we can review it.
            </p>
            <a
              href="mailto:support@shackurahtv.name.ng?subject=Report%20Broken%20Channel%20-%20Shackurah%20TV&body=Channel%20Name%3A%20%0ACountry%2FCategory%3A%20%0AIssue%3A%20"
              className="mt-3 inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-xs font-bold text-white transition hover:bg-red-600"
            >
              Email Broken Channel Report
            </a>
          </div>

          <div>
            <h2 className="text-base font-bold text-white">Copyright / DMCA</h2>
            <p className="mt-1 text-white/75">
              For copyright takedown requests, please visit our{' '}
              <Link href="/dmca" className="font-semibold text-accent hover:underline">
                DMCA Policy
              </Link>{' '}
              page or email{' '}
              <a href="mailto:dmca@shackurahtv.name.ng" className="font-semibold text-accent hover:underline">
                dmca@shackurahtv.name.ng
              </a>
              .
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
