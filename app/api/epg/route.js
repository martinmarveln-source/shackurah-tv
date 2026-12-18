export const revalidate = 3600;

let guideCache = { ts: 0, byName: new Map() };

async function loadGuide() {
  const now = Date.now();
  if (guideCache.byName.size > 0 && now - guideCache.ts < 3600 * 1000) {
    return guideCache.byName;
  }
  try {
    const r = await fetch('https://iptv-org.github.io/api/channels.json', {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(12000),
    });
    if (!r.ok) return guideCache.byName;
    const list = await r.json();
    const map = new Map();
    for (const ch of list) {
      if (!ch?.name) continue;
      map.set(ch.name.toLowerCase().trim(), {
        id: ch.id || '',
        network: ch.network || '',
        country: ch.country || '',
        categories: Array.isArray(ch.categories) ? ch.categories : [],
        website: ch.website || '',
      });
    }
    guideCache = { ts: now, byName: map };
  } catch {
    // keep existing cache on error
  }
  return guideCache.byName;
}

export async function GET(req) {
  const sp = new URL(req.url).searchParams;
  const name = (sp.get('name') || '').trim();
  const cat = (sp.get('cat') || 'Live TV').trim();
  if (!name) {
    return Response.json({ program: 'Live Broadcast', slot: 'On Air Now' });
  }

  const map = await loadGuide();
  const key = name.toLowerCase();
  const info = map.get(key) || map.get(key.replace(/\s+(hd|sd|fhd|4k)$/i, '').trim());

  const now = new Date();
  const startHr = String(now.getHours()).padStart(2, '0');
  const endHr = String((now.getHours() + 1) % 24).padStart(2, '0');
  const slot = `${startHr}:00 – ${endHr}:00`;

  const primaryCat = info?.categories?.[0] || cat;
  const program = info?.network
    ? `${info.network} • Live ${primaryCat}`
    : `Live ${primaryCat} Broadcast`;

  return Response.json(
    {
      program,
      slot,
      network: info?.network || '',
      website: info?.website || '',
      categories: info?.categories || [],
    },
    { headers: { 'Cache-Control': 'public, s-maxage=1800, stale-while-revalidate=3600' } }
  );
}
