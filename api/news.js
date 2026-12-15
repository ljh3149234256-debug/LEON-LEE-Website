// Vercel Serverless Function: 每日生物医药重大新闻电讯
// 服务端抓取公开 RSS，返回最新标题+链接+日期 JSON。靠 CDN 缓存实现每日更新，无需 cron。
const FEEDS = [
  { source: 'STAT News', url: 'https://www.statnews.com/category/biotech/feed/' },
  { source: 'Endpoints News', url: 'https://endpoints.news/feed/' },
  { source: 'BioPharma Dive', url: 'https://www.biopharmadive.com/feeds/news/' },
  { source: 'FDA', url: 'https://www.fda.gov/about-fda/contact-fda/stay-informed/rss-feeds/press-releases/rss.xml' },
  { source: 'GEN', url: 'https://www.genengnews.com/feed/' },
];

function decode(s) {
  return String(s || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/\s+/g, ' ').trim();
}
function pick(block, tag) {
  const m = block.match(new RegExp('<' + tag + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + tag + '>', 'i'));
  return m ? decode(m[1]) : '';
}
function parseFeed(xml, source) {
  const items = [];
  const blocks = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) || xml.match(/<entry[\s>][\s\S]*?<\/entry>/gi) || [];
  for (const b of blocks) {
    let link = pick(b, 'link');
    if (!link) { const m = b.match(/<link[^>]*href="([^"]+)"/i); link = m ? decode(m[1]) : ''; }
    const title = pick(b, 'title');
    const dateRaw = pick(b, 'pubDate') || pick(b, 'published') || pick(b, 'updated') || pick(b, 'dc:date');
    const ts = dateRaw ? Date.parse(dateRaw) : NaN;
    if (title && /^https?:\/\//.test(link)) {
      items.push({ title, link, source, date: isNaN(ts) ? null : new Date(ts).toISOString() });
    }
  }
  return items;
}
async function fetchFeed(feed) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 8000);
  try {
    const r = await fetch(feed.url, {
      signal: ctrl.signal,
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; leonlee.life news ticker)', Accept: 'application/rss+xml, application/xml, text/xml' },
    });
    if (!r.ok) return [];
    return parseFeed(await r.text(), feed.source);
  } catch { return []; } finally { clearTimeout(t); }
}

module.exports = async (req, res) => {
  const all = (await Promise.all(FEEDS.map(fetchFeed))).flat();
  const seen = new Set(); const items = [];
  all.sort((a, b) => (Date.parse(b.date || 0) || 0) - (Date.parse(a.date || 0) || 0));
  for (const it of all) {
    const key = it.title.toLowerCase().slice(0, 80);
    if (seen.has(key)) continue;
    seen.add(key); items.push(it);
    if (items.length >= 8) break;
  }
  res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=86400');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.status(items.length ? 200 : 502).json({ updated: new Date().toISOString(), items });
};
