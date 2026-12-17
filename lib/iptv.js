// Server-only. Fetches small iptv-org slices, never index.m3u.
const B = 'https://iptv-org.github.io/iptv/';
const C = (n) => [n, `${B}countries/${n}.m3u`];
const G = (n) => [n, `${B}categories/${n}.m3u`];

const BLOCK = /supersport|sky sports main event|bein|tnt sports|espn premium|dstv/i;
const ADULT = /adult|xxx|playboy|brazzers|hustler|erotic|18\+/i;
const NON_EN = /arabic|arabia|espa[nñ]ol|spanish|fran[cç]|french|deutsch|german|russia|chinese|cctv|t[uü]rk|hindi|korean|portugu|italia|urdu|persian|farsi|[\u0400-\u04FF\u0600-\u06FF\u0900-\u097F\u4E00-\u9FFF\uAC00-\uD7AF]/i;
const COUNTRY = { ng: 'Nigeria', us: 'USA', uk: 'UK', ca: 'Canada', au: 'Australia', ie: 'Ireland' };
const RANK = Object.keys(COUNTRY);
const EN_CC = new Set([...RANK, 'nz', 'za', 'gh', 'ke']);

const has = (c, g) => c.group.toLowerCase().includes(g);
const en = (c) => (c.lang ? /english/i.test(c.lang) : (EN_CC.has(c.cc) && !NON_EN.test(c.name)) || /english/i.test(c.name));
const byCountry = (c) => COUNTRY[c.cc] || 'World';
const byRules = (rules) => (c) => (rules.find(([, re]) => re.test(c.name)) || ['General'])[0];

export const CATS = {
  news: { u: [C('ng'), G('news')], pick: (c, t) => has(c, 'news') && (t === 'ng' || en(c)), sub: byCountry },
  sports: {
    u: [C('ng'), G('sports')],
    pick: (c, t) => has(c, 'sports') && !BLOCK.test(c.name) && (t === 'ng' || en(c)),
    sub: byRules([
      ['Football', /football|soccer|premier|liga|fifa|uefa|goal|bundesliga|caf/i],
      ['Basketball', /nba|basket/i],
      ['Racing', /f1|formula|racing|motor|nascar|speed/i],
      ['Fighting', /wwe|wrestl|ufc|boxing|mma|fight/i],
      ['Golf & Tennis', /golf|tennis/i],
      ['Other sports', /cricket|rugby|baseball|nfl|hockey|nhl|mlb|olympic|outdoor|fishing|surf|extreme|poker/i],
    ]),
  },
  series: { u: ['us', 'uk', 'ca', 'au', 'ie', 'ng'].map(C), pick: (c) => has(c, 'series') && en(c) && !ADULT.test(c.name), sub: byCountry },
  movies: {
    u: [C('us'), C('uk')],
    pick: (c) => has(c, 'movies') && en(c) && !ADULT.test(c.name),
    sub: byRules([
      ['Horror', /horror|scary|fear|fright|haunt|zombie/i],
      ['Classic', /classic|retro|70s|80s|90s|throwback|rewind|vintage|golden|old/i],
      ['Action', /action|thriller|war|western|crime/i],
      ['Comedy', /comedy|funny|laugh|sitcom/i],
      ['Sci-Fi', /sci-?fi|fantasy|space|trek|alien/i],
      ['Romance', /romance|love|hallmark/i],
      ['Family', /family|kids|disney|animation|cartoon/i],
    ]),
  },
  kids: {
    u: [G('kids')],
    pick: (c) => en(c),
    sub: byRules([
      ['Toddlers', /baby|toddler|nursery|cocomelon|bluey|sesame|little|junior|tiny/i],
      ['Learning', /learn|edu|ted|science|story|abc/i],
      ['Cartoons', /cartoon|nick|disney|toon|anime|pokemon|sponge|looney|boomerang|paw|peppa/i],
    ]),
  },
  nigerian: {
    u: [C('ng')],
    pick: (c) => !has(c, 'news') && !has(c, 'sports'),
    sub: byRules([
      ['Religious', /church|gospel|faith|christ|islam|praise|kingdom|salvation|miracle|tbn|emmanuel|dove/i],
      ['Music', /music|hip|hop|beat|radio|trace|naija|jams/i],
      ['Nollywood', /nollywood|movie|film|cinema|africa magic|epic|yoruba|igbo|hausa|bini/i],
    ]),
  },
};
const TOP_NEWS = /channels|arise|tvc|nta|bbc|cnn|al jazeera english|sky news|dw/i;

function parse(text) {
  const out = [], L = text.split(/\r?\n/);
  for (let i = 0; i < L.length; i++) {
    const l = L[i];
    if (!l.startsWith('#EXTINF')) continue;
    let j = i + 1;
    while (j < L.length && L[j].startsWith('#')) j++;
    const url = (L[j] || '').trim();
    if (!url.startsWith('https://')) continue; // http streams are blocked by browsers on https sites
    const a = (k) => (l.match(new RegExp(k + '="([^"]*)"')) || [])[1] || '';
    const name = l.slice(l.lastIndexOf(',') + 1).replace(/\s*(\(\d{3,4}p\)|\[[^\]]*\])/g, '').trim();
    if (!name) continue;
    const tid = a('tvg-id').split('@')[0];
    let cc = tid.includes('.') ? tid.split('.').pop().toLowerCase() : '';
    if (cc === 'gb') cc = 'uk';
    out.push({ name, logo: a('tvg-logo'), group: a('group-title'), lang: a('tvg-language'), url, cc });
  }
  return out;
}

async function get([tag, url]) {
  try {
    const r = await fetch(url, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(8000) });
    if (!r.ok) return [];
    return parse(await r.text()).map((c) => ({ ...c, tag, cc: c.cc || (COUNTRY[tag] ? tag : '') }));
  } catch {
    return []; // never crash on "fetch failed"
  }
}

export async function getCategory(cat) {
  const d = CATS[cat];
  if (!d) return [];
  const lists = await Promise.all(d.u.map(get));
  const seen = new Set();
  let out = [];
  for (const c of lists.flat()) {
    if (!d.pick(c, c.tag) || seen.has(c.url)) continue;
    seen.add(c.url);
    out.push({ id: Buffer.from(c.url).toString('base64url'), name: c.name, logo: c.logo, cat, sub: d.sub(c), _cc: c.cc });
  }
  if (cat === 'news') {
    const r = (c) => (RANK.indexOf(c._cc) < 0 ? 99 : RANK.indexOf(c._cc));
    out = [...out.filter((c) => TOP_NEWS.test(c.name)), ...out.filter((c) => !TOP_NEWS.test(c.name)).sort((a, b) => r(a) - r(b))];
  }
  return out.map(({ _cc, ...c }) => c);
}

export async function getHome() {
  const keys = Object.keys(CATS);
  const lists = await Promise.all(keys.map(getCategory));
  const rows = {}, counts = {};
  keys.forEach((k, i) => { rows[k] = lists[i].slice(0, 12); counts[k] = lists[i].length; });
  return { rows, counts };
}

export const decodeId = (id) => Buffer.from(id, 'base64url').toString();

let allCache = { ts: 0, items: [], countries: [] };

const regionName = (() => {
  let dn = null;
  try {
    dn = new Intl.DisplayNames(['en'], { type: 'region' });
  } catch {}
  return (cc) => {
    if (!cc) return '';
    if (COUNTRY[cc]) return COUNTRY[cc];
    if (dn && /^[a-z]{2}$/i.test(cc)) {
      try {
        return dn.of(cc.toUpperCase()) || cc.toUpperCase();
      } catch {}
    }
    return cc.toUpperCase();
  };
})();

function parseAll(text) {
  const out = [], L = text.split(/\r?\n/);
  for (let i = 0; i < L.length; i++) {
    const l = L[i];
    if (!l.startsWith('#EXTINF')) continue;
    let j = i + 1;
    while (j < L.length && L[j].startsWith('#')) j++;
    const url = (L[j] || '').trim();
    if (!url || !/^https?:\/\//i.test(url)) continue;
    const a = (k) => (l.match(new RegExp(k + '="([^"]*)"')) || [])[1] || '';
    const name = l.slice(l.lastIndexOf(',') + 1).replace(/\s*(\(\d{3,4}p\)|\[[^\]]*\])/g, '').trim();
    if (!name) continue;
    const tid = a('tvg-id').split('@')[0];
    let cc = tid.includes('.') ? tid.split('.').pop().toLowerCase() : '';
    if (cc === 'gb') cc = 'uk';
    out.push({ name, logo: a('tvg-logo'), group: a('group-title'), lang: a('tvg-language'), url, cc });
  }
  return out;
}

export async function getAllPage({ q = '', cc = '', page = 0 } = {}) {
  const now = Date.now();
  if (!allCache.items.length || now - allCache.ts > 3600 * 1000) {
    try {
      const r = await fetch(`${B}index.m3u`, { cache: 'no-store', signal: AbortSignal.timeout(25000) });
      if (r.ok) {
        const parsed = parseAll(await r.text());
        const seen = new Set();
        const items = [];
        const ccCounts = {};
        for (const c of parsed) {
          if (seen.has(c.url)) continue;
          seen.add(c.url);
          const code = c.cc || '';
          if (code) ccCounts[code] = (ccCounts[code] || 0) + 1;
          items.push({
            id: Buffer.from(c.url).toString('base64url'),
            name: c.name,
            logo: c.logo,
            cat: 'all',
            sub: code ? regionName(code) : c.group || '',
            cc: code,
          });
        }
        const countries = Object.entries(ccCounts)
          .map(([k, n]) => [k, regionName(k), n])
          .sort((a, b) => a[1].localeCompare(b[1]));
        allCache = { ts: now, items, countries };
      }
    } catch {
      // keep previous cache if fetch fails
    }
  }

  const term = q.trim().toLowerCase();
  const filtered = allCache.items.filter(
    (c) => (!cc || c.cc === cc) && (!term || c.name.toLowerCase().includes(term))
  );
  const start = Math.max(0, page) * 60;
  return {
    channels: filtered.slice(start, start + 60),
    total: filtered.length,
    all: allCache.items.length,
    countries: allCache.countries,
  };
}
