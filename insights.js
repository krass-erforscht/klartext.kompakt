// Holt die Statistiken aller veröffentlichten Posts und fasst zusammen, was am besten läuft: node insights.js
const fs = require('fs');
const API = 'https://graph.instagram.com/v23.0';
const { TOKEN_VAR, HANDLE } = require('./config');
const IG_TOKEN = process.env[TOKEN_VAR];
// Jede Anfrage bricht nach 30 s ab: Am 14.12. blieb ein Abruf ohne Antwort hängen und hielt den ganzen Lauf auf
const get = url => fetch(url, { signal: AbortSignal.timeout(30000) });
const METRICS = ['reach', 'likes', 'comments', 'shares', 'saved', 'follows', 'views', 'profile_visits'];
// Bei Reels zusätzlich die Wiedergabezeit: wie lange Leute im Schnitt zuschauen (eines der wichtigsten Signale für den Algorithmus)
const REEL_METRICS = ['reach', 'likes', 'comments', 'shares', 'saved', 'views', 'ig_reels_avg_watch_time', 'ig_reels_video_view_total_time'];

async function insights(mediaId, metrics) {
  const r = await (await get(`${API}/${mediaId}/insights?metric=${metrics.join(',')}&access_token=${IG_TOKEN}`)).json();
  if (r.error) throw new Error(r.error.message);
  return Object.fromEntries(r.data.map(m => [m.name, m.values?.[0]?.value ?? m.total_value?.value ?? 0]));
}

(async () => {
  // Sicherheitsprüfung wie in publish.js/comments.js: nur Zahlen des eigenen Kontos holen
  const me = await (await get(`${API}/me?fields=username&access_token=${IG_TOKEN}`)).json();
  if (me.username !== HANDLE.slice(1)) { console.error(`Token gehört zu @${me.username || '?'}, nicht zu ${HANDLE}. Abbruch.`); process.exit(1); }
  const posted = fs.existsSync('data/posted.json') ? JSON.parse(fs.readFileSync('data/posted.json')) : [];
  for (const p of posted) {
    // Instagram begrenzt die Zahl der Anfragen pro Stunde (gilt für beide Accounts derselben App zusammen):
    // jeden Post höchstens einmal am Tag abfragen, nach 30 Tagen ändern sich die Zahlen kaum noch
    const age = Date.now() - new Date(p.postedAt);
    if (!p.mediaId || (p.statsAt && Date.now() - new Date(p.statsAt) < 20 * 36e5) || (p.stats && age > 30 * 864e5)) continue;
    try {
      // Beim Format „video“ ist der Hauptpost selbst ein Reel, das andere Kennzahlen hat
      const prev = p.stats, prevReel = p.reelStats;
      p.stats = await insights(p.mediaId, p.format === 'video' ? REEL_METRICS : METRICS);
      // Karussell und Reel zum selben Thema zählen zusammen, die Reel-Zahlen stehen zusätzlich einzeln da
      if (p.reelMediaId) {
        p.reelStats = await insights(p.reelMediaId, REEL_METRICS);
        for (const k of ['reach', 'likes', 'comments', 'shares', 'saved']) p.stats[k] += p.reelStats[k] || 0;
      }
      // Reichweite kann nicht sinken: Am 14.12. meldete Instagram für fast alle Posts plötzlich 0 und hätte die echten Zahlen überschrieben
      if (prev && (prev.reach || 0) > (p.stats.reach || 0)) {
        console.error(`${p.id}: Instagram meldet ${p.stats.reach} statt ${prev.reach} Konten – alte Zahlen bleiben`);
        p.stats = prev; if (prevReel) p.reelStats = prevReel; continue;
      }
      p.statsAt = new Date().toISOString();
    } catch (e) { console.error(`${p.id}: ${e.message}`); }
  }
  fs.writeFileSync('data/posted.json', JSON.stringify(posted, null, 2));

  // Followerzahl einmal pro Tag merken, um zu sehen, welche Posts Follower bringen
  try {
    const me = await (await get(`${API}/me?fields=followers_count,media_count&access_token=${IG_TOKEN}`)).json();
    const file = 'data/account.json', acc = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : [];
    const day = new Date().toISOString().slice(0, 10);
    if (me.followers_count != null) {
      const row = { day, followers: me.followers_count, posts: me.media_count };
      const i = acc.findIndex(a => a.day === day);
      if (i >= 0) acc[i] = row; else acc.push(row);
      fs.writeFileSync(file, JSON.stringify(acc, null, 2));
    }
  } catch (e) { console.error(`Konto: ${e.message}`); }

  // Punkte pro Post: Shares und Saves zählen am meisten, weil Instagram sie am stärksten belohnt
  const score = s => s ? (s.shares * 5 + s.saved * 4 + (s.follows || 0) * 6 + s.comments * 2 + s.likes) / Math.max(s.reach, 1) * 100 : null;
  const groups = {};
  // Erst ab 30 erreichten Konten zählt ein Post, sonst verzerren einzelne Likes das Ranking
  for (const p of posted.filter(p => p.stats && p.stats.reach >= 30)) {
    const hour = +new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', hour: '2-digit', hourCycle: 'h23' }).format(new Date(p.postedAt));
    for (const key of [`thema:${p.topic}`, `ton:${p.tone}`, `uhrzeit:${hour}`, `format:${p.format || 'bilder'}`]) {
      (groups[key] ||= []).push({ punkte: score(p.stats), reach: p.stats.reach, follows: p.stats.follows || 0 });
    }
  }
  const summary = Object.entries(groups)
    .map(([k, v]) => {
      const avg = f => +(v.reduce((a, b) => a + b[f], 0) / v.length).toFixed(2);
      return { gruppe: k, posts: v.length, punkte: avg('punkte'), reichweite: Math.round(avg('reach')), follower: avg('follows') };
    })
    .sort((a, b) => b.punkte - a.punkte);
  fs.writeFileSync('data/learnings.json', JSON.stringify({ aktualisiert: new Date().toISOString(), ranking: summary }, null, 2));
  console.table(summary);
})();
