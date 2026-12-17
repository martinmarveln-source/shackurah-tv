import { getCategory, getHome, getAllPage } from '../../../lib/iptv';
export async function GET(req) {
  const sp = new URL(req.url).searchParams;
  const cat = sp.get('cat') || 'news';
  if (cat === 'all') {
    const body = await getAllPage({ q: sp.get('q') || '', cc: sp.get('cc') || '', page: Number(sp.get('page')) || 0 });
    return Response.json(body);
  }
  let body;
  if (cat === 'home') { const h = await getHome(); body = { channels: h.rows, counts: h.counts }; }
  else { const channels = await getCategory(cat); body = { channels, counts: { [cat]: channels.length } }; }
  return Response.json(body, { headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' } });
}
