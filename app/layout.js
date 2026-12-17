import './globals.css';
import { Outfit } from 'next/font/google';
import AccessGate from '../components/AccessGate';

const font = Outfit({ subsets: ['latin'] });

export const metadata = {
  title: 'Shackurah TV',
  description: 'Free live TV: news, sports, series, movies, kids and Nigerian channels.',
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0b0e14',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={font.className}>
        <AccessGate>{children}</AccessGate>
      </body>
    </html>
  );
}
