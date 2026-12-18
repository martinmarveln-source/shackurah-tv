export const dynamic = 'force-dynamic';

const ALLOWED_REFERER = /(shackurahtv\.name\.ng|shackurah-tv2\.vercel\.app|localhost)/i;
const PRIVATE_HOST =
  /^(localhost|127\.0\.0\.1|0\.0\.0\.0|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+|169\.254\.\d+\.\d+|\[?::1\]?|.*\.local)$/i;
const ALLOWED_EXT = /\.(m3u8|ts|mp4|m3u|aac|mpd)$/i;

function isAllowedReferer(req) {
  const referer = req.headers.get('referer') || '';
  if (!referer) return false;
  return ALLOWED_REFERER.test(referer);
}

function validateStreamUrl(raw) {
  try {
    const u = new URL(raw);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') {
      return { ok: false, reason: 'Invalid protocol' };
    }
    if (PRIVATE_HOST.test(u.hostname)) {
      return { ok: false, reason: 'Blocked private host' };
    }
    if (!ALLOWED_EXT.test(u.pathname)) {
      return { ok: false, reason: 'Unsupported stream extension' };
    }
    return { ok: true, url: u };
  } catch {
    return { ok: false, reason: 'Invalid stream URL' };
  }
}

function toProxyUrl(target, base) {
  try {
    const abs = new URL(target, base).toString();
    return `/api/stream?url=${encodeURIComponent(abs)}`;
  } catch {
    return target;
  }
}

function rewriteM3u8(text, baseUrl) {
  return text
    .split(/\r?\n/)
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return line;
      if (trimmed.startsWith('#')) {
        return line.replace(/URI="([^"]+)"/g, (_, uri) => `URI="${toProxyUrl(uri, baseUrl)}"`);
      }
      return toProxyUrl(trimmed, baseUrl);
    })
    .join('\n');
}

export async function OPTIONS(req) {
  if (!isAllowedReferer(req)) {
    return new Response('Forbidden', { status: 403 });
  }
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Range, Content-Type',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

export async function GET(req) {
  if (!isAllowedReferer(req)) {
    return Response.json({ error: 'Forbidden' }, { status: 403 });
  }

  const target = new URL(req.url).searchParams.get('url') || '';
  const check = validateStreamUrl(target);
  if (!check.ok) {
    return Response.json({ error: check.reason }, { status: 400 });
  }

  const ctrl = new AbortController();
  const timeout = setTimeout(() => ctrl.abort(), 12000);

  try {
    const reqHeaders = {
      'User-Agent': 'VLC/3.0.18 LibVLC/3.0.18',
      Accept: '*/*',
    };
    const range = req.headers.get('range');
    if (range) reqHeaders.Range = range;

    const upstream = await fetch(target, {
      redirect: 'follow',
      signal: ctrl.signal,
      headers: reqHeaders,
    });

    if (!upstream.ok && upstream.status !== 206) {
      return new Response('Upstream error', {
        status: upstream.status,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'X-Content-Type-Options': 'nosniff',
        },
      });
    }

    const ct = (upstream.headers.get('content-type') || '').toLowerCase();
    const finalUrl = upstream.url || target;
    const isPlaylist =
      ct.includes('mpegurl') ||
      ct.includes('x-mpegurl') ||
      /\.m3u8?(\?|$)/i.test(finalUrl);

    if (isPlaylist) {
      const body = await upstream.text();
      const rewritten = body.trimStart().startsWith('#EXTM3U') ? rewriteM3u8(body, finalUrl) : body;
      return new Response(rewritten, {
        status: 200,
        headers: {
          'Content-Type': 'application/vnd.apple.mpegurl',
          'Access-Control-Allow-Origin': '*',
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
        },
      });
    }

    const resHeaders = {
      'Content-Type': upstream.headers.get('content-type') || 'video/mp2t',
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    };
    const contentRange = upstream.headers.get('content-range');
    const acceptRanges = upstream.headers.get('accept-ranges');
    if (contentRange) resHeaders['Content-Range'] = contentRange;
    if (acceptRanges) resHeaders['Accept-Ranges'] = acceptRanges;

    return new Response(upstream.body, {
      status: upstream.status === 206 ? 206 : 200,
      headers: resHeaders,
    });
  } catch {
    return new Response('Stream unreachable', {
      status: 502,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } finally {
    clearTimeout(timeout);
  }
}
