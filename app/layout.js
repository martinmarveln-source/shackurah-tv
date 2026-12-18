import './globals.css';
import { Outfit } from 'next/font/google';
import AccessGate from '../components/AccessGate';

const font = Outfit({ subsets: ['latin'] });

export const metadata = {
  metadataBase: new URL('https://www.shackurahtv.name.ng'),
  title: 'Shackurah TV',
  description: 'Free live TV: news, sports, series, movies, kids and Nigerian channels.',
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
      <body className={font.className}>
        <AccessGate>{children}</AccessGate>
      </body>
    </html>
  );
}
