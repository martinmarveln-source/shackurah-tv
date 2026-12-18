import Link from 'next/link';

export const metadata = {
  title: 'Privacy Policy - Shackurah TV',
  description: 'Privacy policy for Shackurah TV streaming PWA.',
};

export default function PrivacyPage() {
  return (
    <main className="mx-auto min-h-screen max-w-3xl bg-ink px-4 py-8 text-white sm:px-6">
      <Link
        href="/"
        className="mb-6 inline-flex items-center gap-2 rounded-full border border-line bg-panel px-4 py-1.5 text-xs font-semibold text-white/85 transition hover:border-accent hover:text-white"
      >
        ← Back to Shackurah TV
      </Link>

      <div className="rounded-2xl border border-line bg-panel p-6 shadow-xl sm:p-8">
        <h1 className="text-2xl font-extrabold text-white sm:text-3xl">Privacy Policy</h1>
        <p className="mt-2 text-xs text-white/50">Last updated: December 2026</p>

        <div className="mt-6 space-y-4 text-sm leading-relaxed text-white/80">
          <p className="rounded-xl border border-line bg-ink/70 p-4 text-white/85">
            <strong>Cookie Consent - Last updated December 2026.</strong> We ask for your consent
            before Monetag/ads cookies are loaded. If you Decline, ads will not load. You can
            change your choice via <strong>Cookie Settings</strong> in the footer.
          </p>
          <p>
            <strong>No Account or Personal Data Collection:</strong> Shackurah TV collects no
            personal account data, requires no login, and does not process or store any payment
            information.
          </p>
          <p>
            <strong>Third-Party Advertising &amp; Analytics:</strong> We use third-party advertising
            networks (such as Monetag, Adsterra, and Google) and analytics providers that may use
            cookies, IP address, device ID, and advertising ID to serve and measure personalized ads.
          </p>
          <p>
            <strong>Your Choices:</strong> Users can clear cookies or disable personalized ads at any
            time through their browser or device privacy settings.
          </p>
          <p>
            <strong>Local Device Storage (PWA):</strong> The Shackurah TV PWA uses{' '}
            <code className="rounded bg-ink px-1.5 py-0.5 text-xs">localStorage</code> strictly on
            your own device to remember your favorite channels, volume, brightness, recently watched
            list, and reported channels. This data is never sent to our servers.
          </p>
        </div>
      </div>
    </main>
  );
}
