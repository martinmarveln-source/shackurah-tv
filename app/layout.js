import './globals.css';
import Link from 'next/link';
import { Outfit } from 'next/font/google';
import MonetagPopunder from '../components/MonetagPopunder';
import CookieConsent, { CookieSettingsButton } from '../components/CookieConsent';

const font = Outfit({ subsets: ['latin'] });

export const metadata = {
  metadataBase: new URL('https://www.shackurahtv.name.ng'),
  alternates: { canonical: '/' },
  title: 'Shackurah TV - Watch Live TV & Movies Online Free',
  description:
    'Watch live TV channels, sports, movies and series online free on Shackurah TV. Install app for Android & iOS. We do not host files.',
  keywords: [
    'Shackurah TV',
    'watch live TV free',
    'Nigerian TV channels online',
    'Channels TV live',
    'free live sports streaming',
    'free live news TV',
    'online TV PWA',
    'watch movies and series free',
  ],
  robots: 'index, follow',
  manifest: '/manifest.webmanifest',
  openGraph: {
    type: 'website',
    url: 'https://www.shackurahtv.name.ng/',
    siteName: 'Shackurah TV',
    title: 'Shackurah TV - Watch Live TV & Movies Online Free',
    description:
      'Watch 11,500+ live TV channels including Nigerian, UK, and US news, sports, movies, series, and kids channels free on Shackurah TV.',
    images: [{ url: '/icon-512.png', width: 512, height: 512, alt: 'Shackurah TV' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Shackurah TV - Watch Live TV & Movies Online Free',
    description:
      'Watch live Nigerian & international TV channels, sports, movies, and news free on Shackurah TV.',
    images: ['/icon-512.png'],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Shackurah TV',
  },
  icons: {
    icon: [
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#E50914',
};

const JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Shackurah TV',
  url: 'https://www.shackurahtv.name.ng/',
  applicationCategory: 'EntertainmentApplication',
  operatingSystem: 'Android, iOS, Web',
  description:
    'Watch live TV channels, sports, movies, news, and Nigerian channels free on Shackurah TV.',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <meta name="monetag" content="2c8a05b4e4c1e33576082f32818ec56a" />
        <script type="application/ld+json">{JSON.stringify(JSON_LD)}</script>
      </head>
      <body className={`${font.className} flex min-h-screen flex-col bg-ink text-white`}>
        <div className="flex-1">{children}</div>
        <MonetagPopunder />
        <CookieConsent />
        <footer className="border-t border-line/80 bg-ink px-4 pb-24 pt-5 text-center text-xs text-white/50 sm:px-6 md:pb-6">
          <p className="mx-auto max-w-4xl leading-relaxed">
            © 2026 Shackurah TV. All rights reserved. Shackurah TV does not host any files on its
            server. All content is provided by non-affiliated third parties.
          </p>
          <nav
            aria-label="Legal links"
            className="mt-2.5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-[11px] text-white/60"
          >
            <Link href="/dmca" className="hover:text-white hover:underline">
              DMCA
            </Link>
            <span aria-hidden="true">|</span>
            <Link href="/privacy" className="hover:text-white hover:underline">
              Privacy Policy
            </Link>
            <span aria-hidden="true">|</span>
            <Link href="/terms" className="hover:text-white hover:underline">
              Terms
            </Link>
            <span aria-hidden="true">|</span>
            <Link href="/contact" className="hover:text-white hover:underline">
              Contact
            </Link>
            <span aria-hidden="true">|</span>
            <CookieSettingsButton />
          </nav>
        </footer>
      </body>
    </html>
  );
}
