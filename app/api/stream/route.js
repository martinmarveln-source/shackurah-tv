export const dynamic = 'force-dynamic';

const BLOCKED_HOST = /^(localhost|127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|0\.0\.0\.0|\[::1\])/i;

function isAllowedUrl(raw) {
  try {
    const u = new URL(raw);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return false;
    if (BLOCKED_HOST.test(u.hostname)) return false;
    return true;
  } catch {
    return false;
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

export async function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': '*',
    },
  });
}

export async function GET(req) {
  const target = new URL(req.url).searchParams.get('url') || '';
  if (!isAllowedUrl(target)) {
    return Response.json({ error: 'Invalid stream URL' }, { status: 400 });
  }

  try {
    const upstream = await fetch(target, {
      redirect: 'follow',
      signal: AbortSignal.timeout(12000),
      headers: {
        'User-Agent': 'VLC/3.0.18 LibVLC/3.0.18',
        Accept: '*/*',
      },
    });

    if (!upstream.ok) {
      return new Response('Upstream error', {
        status: upstream.status,
        headers: { 'Access-Control-Allow-Origin': '*' },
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
        },
      });
    }

    return new Response(upstream.body, {
      status: 200,
      headers: {
        'Content-Type': upstream.headers.get('content-type') || 'video/mp2t',
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'no-store',
      },
    });
  } catch {
    return new Response('Stream unreachable', {
      status: 502,
      headers: { 'Access-Control-Allow-Origin': '*' },
    });
  }
}
