export default function sitemap() {
  const base = 'https://www.shackurahtv.name.ng';
  const now = new Date();
  return [
    { url: `${base}/`, lastModified: now, changeFrequency: 'hourly', priority: 1.0 },
    { url: `${base}/dmca`, lastModified: now, changeFrequency: 'monthly', priority: 0.4 },
    { url: `${base}/privacy`, lastModified: now, changeFrequency: 'monthly', priority: 0.4 },
    { url: `${base}/terms`, lastModified: now, changeFrequency: 'monthly', priority: 0.4 },
    { url: `${base}/contact`, lastModified: now, changeFrequency: 'monthly', priority: 0.5 },
  ];
}
