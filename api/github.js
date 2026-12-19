// Live GitHub contribution calendar for Manjurul-Islam.
// Reads GitHub's public contributions page (no token needed) and returns
// { updated, total, days:[{date,count,level}] }. Cached at Vercel's edge for
// 5 minutes, so new commits show up on the site within minutes.
const USER = 'Manjurul-Islam';

module.exports = async (req, res) => {
  try {
    const r = await fetch(`https://github.com/users/${USER}/contributions`, {
      headers: { 'User-Agent': 'manjurul-portfolio', Accept: 'text/html' },
    });
    if (!r.ok) throw new Error('GitHub responded ' + r.status);
    const html = await r.text();

    // day cells: id -> { date, level }
    const cells = {};
    for (const m of html.matchAll(/<td\b[^>]*ContributionCalendar-day[^>]*>/g)) {
      const tag = m[0];
      const id = (tag.match(/id="([^"]+)"/) || [])[1];
      const date = (tag.match(/data-date="([^"]+)"/) || [])[1];
      const level = +((tag.match(/data-level="(\d)"/) || [])[1] || 0);
      if (id && date) cells[id] = { date, level, count: 0 };
    }
    // tooltips carry the counts: "5 contributions on December 3rd." / "No contributions on ..."
    for (const m of html.matchAll(/<tool-tip\b[^>]*for="([^"]+)"[^>]*>([^<]*)<\/tool-tip>/g)) {
      const c = cells[m[1]]; if (!c) continue;
      const n = m[2].match(/^([\d,]+) contribution/);
      c.count = n ? +n[1].replace(/,/g, '') : 0;
    }
    const days = Object.values(cells).sort((a, b) => (a.date < b.date ? -1 : 1));
    if (days.length < 300) throw new Error('Unexpected calendar format');
    const total = days.reduce((t, d) => t + d.count, 0);

    res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600, max-age=0');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.status(200).json({ updated: new Date().toISOString(), total, days });
  } catch (e) {
    res.setHeader('Cache-Control', 'no-store');
    res.status(502).json({ error: String(e.message || e) });
  }
};
