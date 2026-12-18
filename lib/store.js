const FAV_KEY = 'mtv_fav';
const RECENT_KEY = 'mtv_recent';
const PROGRESS_KEY = 'stv_progress';
const WORKING_KEY = 'stv_working';
const FAST_KEY = 'stv_fast_mode';
const BROKEN_KEY = 'reportedChannels';

export const read = (k, fallback = []) => {
  try {
    const raw = localStorage.getItem(k);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

export const write = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {}
};

export const getFavs = () => read(FAV_KEY, []);

export const toggleFav = (c) => {
  const f = getFavs();
  const has = f.some((x) => x.id === c.id);
  write(FAV_KEY, has ? f.filter((x) => x.id !== c.id) : [c, ...f]);
  return !has;
};

export const removeFav = (id) => {
  const next = getFavs().filter((x) => x.id !== id);
  write(FAV_KEY, next);
  return next;
};

export const getRecent = () => read(RECENT_KEY, []).slice(0, 10);

export const addRecent = (c) => {
  const next = [c, ...getRecent().filter((x) => x.id !== c.id)].slice(0, 10);
  write(RECENT_KEY, next);
};

export const getProgressMap = () => read(PROGRESS_KEY, {});

export const saveProgress = (id, percent) => {
  const map = getProgressMap();
  map[id] = { percent: Math.min(98, Math.max(8, Math.round(percent))), updatedAt: Date.now() };
  write(PROGRESS_KEY, map);
};

export const getFastMode = () => {
  try {
    const v = localStorage.getItem(FAST_KEY);
    return v === null ? true : v === '1';
  } catch {
    return true;
  }
};

export const setFastModeStorage = (on) => {
  try {
    localStorage.setItem(FAST_KEY, on ? '1' : '0');
  } catch {}
};

export const markWorking = (id) => {
  const map = read(WORKING_KEY, {});
  map[id] = Date.now();
  write(WORKING_KEY, map);
};

export const isRecentlyWorking = (id, maxAgeMs = 5 * 60 * 1000) => {
  const map = read(WORKING_KEY, {});
  const ts = map[id];
  return typeof ts === 'number' && Date.now() - ts <= maxAgeMs;
};

export const markBroken = (id, name = '') => {
  const list = read(BROKEN_KEY, []);
  const arr = Array.isArray(list) ? list : [];
  if (!arr.some((x) => (typeof x === 'string' ? x === id : x?.id === id))) {
    write(BROKEN_KEY, [...arr, { id, name, reportedAt: Date.now() }]);
  }
};

export const getReportedSet = () => {
  const list = read(BROKEN_KEY, []);
  if (!Array.isArray(list)) return new Set();
  return new Set(list.map((x) => (typeof x === 'string' ? x : x?.id)).filter(Boolean));
};

export const isBrokenChannel = (id) => getReportedSet().has(id);

export const isNigerianChannel = (c) => {
  if (!c) return false;
  if (c.cat === 'nigerian' || c.sub === 'Nigeria' || c.cc === 'ng') return true;
  return /\b(channels|arise|tvc|nta|ait|silverbird|wazobia|lagos|nigeria|naija|africa magic|dove|emmanuel)\b/i.test(
    c.name || ''
  );
};

export const isPremiumChannel = (c) => {
  if (!c) return false;
  if (c.premium) return true;
  return /supersport|sky sports main event|bein|tnt sports|espn premium|dstv/i.test(c.name || '');
};

export const countryFlag = (cc) => {
  if (!cc || cc.length !== 2) return '';
  const code = cc.toLowerCase() === 'uk' ? 'GB' : cc.toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) return '';
  return String.fromCodePoint(...[...code].map((ch) => 0x1f1e6 + ch.charCodeAt(0) - 65));
};

export const href = (c) =>
  `/watch/${c.id}?${new URLSearchParams({
    n: c.name || 'Channel',
    l: c.logo || '',
    c: c.cat || 'news',
    ...(c.sub ? { s: c.sub } : {}),
    ...(c.cc ? { cc: c.cc } : {}),
    ...(isPremiumChannel(c) ? { p: '1' } : {}),
  })}`;
