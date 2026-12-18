import Link from 'next/link';

export const metadata = {
  title: 'DMCA / Copyright Policy - Shackurah TV',
  description: 'DMCA and copyright takedown policy for Shackurah TV.',
};

export default function DmcaPage() {
  return (
    <main className="mx-auto min-h-screen max-w-3xl bg-ink px-4 py-8 text-white sm:px-6">
      <Link
        href="/"
        className="mb-6 inline-flex items-center gap-2 rounded-full border border-line bg-panel px-4 py-1.5 text-xs font-semibold text-white/85 transition hover:border-accent hover:text-white"
      >
        ← Back to Shackurah TV
      </Link>

      <div className="rounded-2xl border border-line bg-panel p-6 shadow-xl sm:p-8">
        <h1 className="text-2xl font-extrabold text-white sm:text-3xl">
          DMCA / Copyright Policy - Shackurah TV
        </h1>
        <p className="mt-2 text-xs text-white/50">Last updated: December 2026</p>

        <div className="mt-6 space-y-4 text-sm leading-relaxed text-white/80">
          <p>
            Shackurah TV does not host, store, upload, or distribute any media files, movies, TV
            channels, or streams on its servers. All content is provided by third-party external
            sources over which we have no control.
          </p>
          <p>We merely provide a user interface to publicly available streams.</p>

          <h2 className="pt-2 text-base font-bold text-white">Takedown Process</h2>
          <p>
            If you are a copyright owner and believe content linked through our app infringes your
            rights, please contact us at{' '}
            <a href="mailto:dmca@shackurahtv.name.ng" className="font-semibold text-accent hover:underline">
              dmca@shackurahtv.name.ng
            </a>{' '}
            with:
          </p>
          <ul className="list-disc space-y-1.5 pl-5 text-white/75">
            <li>Your full name and company or organization name</li>
            <li>Proof of copyright ownership or authorization to act on the owner&apos;s behalf</li>
            <li>Direct URL to the infringing link on our site</li>
            <li>The original copyrighted URL or stream source</li>
          </ul>
          <p>We will review and remove / block access within 24-48 hours.</p>

          <p className="rounded-xl border border-line bg-ink/70 p-4 text-xs text-white/70">
            Repeated infringement by third-party sources is out of our control. We are not
            responsible for streams hosted by third parties.
          </p>
        </div>

        <div className="mt-6">
          <a
            href="mailto:dmca@shackurahtv.name.ng?subject=DMCA%20Takedown%20Request%20-%20Shackurah%20TV"
            className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-bold text-white shadow transition hover:bg-red-600"
          >
            Send Takedown Request to dmca@shackurahtv.name.ng
          </a>
        </div>
      </div>
    </main>
  );
}
