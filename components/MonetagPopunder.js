'use client';

import Script from 'next/script';
import { usePathname } from 'next/navigation';

const EXCLUDED_PATHS = ['/dmca', '/privacy', '/terms', '/contact'];

export default function MonetagPopunder() {
  const pathname = usePathname() || '/';
  const isLegalPage = EXCLUDED_PATHS.some((prefix) => pathname.startsWith(prefix));

  if (isLegalPage) {
    return null;
  }

  return (
    <Script
      id="monetag-popunder"
      src="https://al5sm.com/tag.min.js"
      data-zone="12518359"
      strategy="afterInteractive"
    />
  );
}
