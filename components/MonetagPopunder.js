'use client';

import { useEffect, useState } from 'react';
import Script from 'next/script';
import { usePathname } from 'next/navigation';

const EXCLUDED_PATHS = ['/dmca', '/privacy', '/terms', '/contact'];
const CONSENT_KEY = 'shackurah_cookie_consent';

export default function MonetagPopunder() {
  const pathname = usePathname() || '/';
  const [hasConsent, setHasConsent] = useState(false);

  useEffect(() => {
    try {
      setHasConsent(localStorage.getItem(CONSENT_KEY) === 'accepted');
    } catch {
      setHasConsent(false);
    }

    const onAccept = () => setHasConsent(true);
    window.addEventListener('cookie-consent-accepted', onAccept);
    return () => window.removeEventListener('cookie-consent-accepted', onAccept);
  }, []);

  const isLegalPage = EXCLUDED_PATHS.some((prefix) => pathname.startsWith(prefix));
  if (isLegalPage || hasConsent !== true) {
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
