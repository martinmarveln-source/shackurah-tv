import './globals.css';
import Link from 'next/link';
import { Outfit } from 'next/font/google';
import MonetagPopunder from '../components/MonetagPopunder';
import CookieConsent, { CookieSettingsButton } from '../components/CookieConsent';

const font = Outfit({ subsets: ['latin'] });

export const metadata = {
  metadataBase: new URL('https://www.shackurahtv.name.ng'),
  title: 'Shackurah TV - Watch Live TV & Movies Online Free',
  description:
    'Watch live TV channels, sports, movies and series online free on Shackurah TV. Install app for Android & iOS. We do not host files.',
  robots: 'index, follow',
  manifest: '/manifest.webmanifest',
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

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <meta name="monetag" content="2c8a05b4e4c1e33576082f32818ec56a" />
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
