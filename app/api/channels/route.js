import { getCategory, getHome, getAllPage } from '../../../lib/iptv';

export const revalidate = 3600;

export async function GET(req) {
  const sp = new URL(req.url).searchParams;
  const cat = sp.get('cat') || 'news';
  if (cat === 'all') {
    const body = await getAllPage({
      q: sp.get('q') || '',
      cc: sp.get('cc') || '',
      category: sp.get('category') || '',
      lang: sp.get('lang') || '',
      letter: sp.get('letter') || '',
      sort: sp.get('sort') || 'popular',
      fast: sp.get('fast') !== '0',
      page: Number(sp.get('page')) || 0,
    });
    return Response.json(body, {
      headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' },
    });
  }
  let body;
  if (cat === 'home') { const h = await getHome(); body = { channels: h.rows, counts: h.counts }; }
  else { const channels = await getCategory(cat); body = { channels, counts: { [cat]: channels.length } }; }
  return Response.json(body, { headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' } });
}
