// Veröffentlicht einen gerenderten Post auf Instagram (Aufrufvarianten siehe unten über dem Hauptteil).
// Braucht KLARTEXT_IG_TOKEN (Instagram-Zugriffsschlüssel, Name siehe config.js) als Umgebungsvariable.
// Die Dateien unter out/<id>/ müssen vorher ins GitHub-Repo gepusht sein, damit Instagram sie abrufen kann.
const fs = require('fs');
const { execFileSync } = require('child_process');
const { HANDLE, REPO, TOKEN_VAR } = require('./config');
const API = 'https://graph.instagram.com/v23.0';
const { KLARTEXT_IG_USER_ID: IG_USER_ID = 'me' } = process.env;
const IG_TOKEN = process.env[TOKEN_VAR];
const GITHUB_RAW_BASE = process.env.GITHUB_RAW_BASE || `https://raw.githubusercontent.com/${REPO}/main`;

async function call(path, params) {
  const res = await fetch(`${API}/${path}`, { method: 'POST', body: new URLSearchParams({ ...params, access_token: IG_TOKEN }) });
  const json = await res.json();
  if (json.error) throw new Error(`${path}: ${json.error.message}`);
  return json;
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

// Instagram erlaubt seit Dezember 2025 höchstens 5 Hashtags pro Post; überzählige werden entfernt
function limitHashtags(caption) {
  let n = 0;
  return caption.replace(/#[\p{L}\p{N}_]+/gu, tag => (++n <= 5 ? tag : '')).replace(/[ \t]+$/gm, '').trim();
}

// Bildbeschreibung für blinde Menschen und die Instagram-Suche: der Text der Folie ohne Formatierung
function altText(post, slide) {
  const text = [slide.big, slide.title, ...(slide.text || [])].filter(Boolean).join(' ').replace(/\*\*/g, '');
  return `Folie von ${HANDLE} (${post.category}): ${text}`.slice(0, 1000);
}

// GitHub liefert Videos ohne Video-Dateityp aus; jsDelivr spiegelt das Repo mit richtigem Typ.
// Die Commit-ID in der Adresse verhindert, dass eine alte Version aus dem Zwischenspeicher kommt.
// Videos liegen zusätzlich unter docs/v/<id>/ und werden über GitHub Pages ausgeliefert (richtiger Dateityp, zuverlässiger als jsDelivr,
// das neue Commits oft minutenlang nicht kennt). Fehlt die Kopie dort, wird jsDelivr genommen.
const PAGES = `https://${REPO.split('/')[0]}.github.io/${REPO.split('/')[1]}`;
function mediaUrl(post, name) {
  return fs.existsSync(`docs/v/${post.id}/${name}`) ? `${PAGES}/v/${post.id}/${name}` : cdnUrl(post, name);
}

function cdnUrl(post, name) {
  // Der Commit, in dem die Datei zuletzt geändert wurde (nicht HEAD): den kennt jsDelivr meist schon, ein ganz neuer HEAD liefert oft noch 404
  const file = `out/${post.id}/${name}`;
  const sha = execFileSync('git', ['log', '-1', '--format=%H', '--', file]).toString().trim() || execFileSync('git', ['rev-parse', 'HEAD']).toString().trim();
  return `https://cdn.jsdelivr.net/gh/${REPO}@${sha}/${file}`;
}

// Vor dem Weitergeben an Instagram warten, bis jsDelivr die Datei wirklich ausliefert (sonst „Video-Verarbeitung: ERROR“), höchstens 3 Minuten
async function waitCdn(url) {
  for (let i = 0; i < 18; i++) {
    try { if ((await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(20000) })).ok) return; } catch {}
    await sleep(10000);
  }
  console.error(`Achtung: ${url} ist noch nicht abrufbar`);
}

// Instagram verarbeitet Videos im Hintergrund; bis zu 10 Minuten warten
async function waitReady(containerId) {
  for (let i = 0; i < 60; i++) {
    await sleep(10000);
    const r = await (await fetch(`${API}/${containerId}?fields=status_code,status&access_token=${IG_TOKEN}`)).json();
    if (r.status_code === 'FINISHED') return;
    if (r.status_code === 'ERROR' || r.status_code === 'EXPIRED') throw new Error(`Video-Verarbeitung: ${r.status}`);
  }
  throw new Error('Video-Verarbeitung dauert zu lange');
}

// Beschreibung mit allen Pflicht-Nachweisen: Musik (CC BY) und Video, falls noch nicht drinsteht
function fullCaption(post, musicFile) {
  const music = musicFile && fs.existsSync(`out/${post.id}/${musicFile}`) ? JSON.parse(fs.readFileSync(`out/${post.id}/${musicFile}`)) : null;
  const v = post.video;
  const videoCredit = v && !post.caption.includes(v.credit) ? `\n${v.symbolisch ? 'Symbolvideo' : 'Video'}: ${v.credit}, ${v.license}` : '';
  return limitHashtags(post.caption) + videoCredit + (music?.credit ? `\n${music.credit}` : '');
}

function logPost(post, fields) {
  const log = fs.existsSync('data/posted.json') ? JSON.parse(fs.readFileSync('data/posted.json')) : [];
  let entry = log.find(p => p.id === post.id);
  if (!entry) log.push(entry = { id: post.id, postedAt: new Date().toISOString(), topic: post.topic, tone: post.tone, sourceUrl: post.sources[0].url, sourceUrls: post.sources.map(s => s.url) });
  Object.assign(entry, fields);
  fs.writeFileSync('data/posted.json', JSON.stringify(log, null, 2));
}

// Schutz vor doppelten Posts (z. B. wenn ein Lauf nach einem Fehler neu startet, obwohl Instagram schon veröffentlicht hat):
// Gibt es in den letzten 6 Stunden schon einen Beitrag dieser Art mit demselben Anfang der Beschreibung, wird dessen ID genommen.
async function alreadyPosted(post, productType, afterError = false) {
  const start = post.caption.slice(0, 60);
  const r = await (await fetch(`${API}/me/media?fields=id,caption,timestamp,media_product_type&limit=10&access_token=${IG_TOKEN}`)).json();
  const hit = (r.data || []).find(m => m.media_product_type === productType && (m.caption || '').startsWith(start) &&
    Date.now() - new Date(m.timestamp) < 6 * 36e5);
  if (hit) console.error(afterError
    ? `Instagram meldete einen Fehler (meist „request limit“), der Beitrag ist aber erschienen (${hit.id}). Alles in Ordnung.`
    : `Schon veröffentlicht (${hit.id}), poste nicht noch einmal.`);
  return hit?.id;
}

// Instagram meldet bei media_publish manchmal „Application request limit reached“, veröffentlicht aber trotzdem.
// Darum nach einem Fehler kurz warten und nachsehen, ob der Beitrag schon da ist, statt den Lauf abbrechen zu lassen.
async function publishContainer(post, containerId, productType) {
  try {
    return (await call(`${IG_USER_ID}/media_publish`, { creation_id: containerId })).id;
  } catch (e) {
    await sleep(15000);
    const id = await alreadyPosted(post, productType, true);
    if (id) return id;
    throw e;
  }
}

// Reel veröffentlichen: das Folien-Reel nur im Reels-Tab, das Video-Reel auch im Feed
async function publishReel(post, { file, musicFile, feed }) {
  const existing = await alreadyPosted(post, 'REELS');
  if (existing) return existing;
  const url = mediaUrl(post, file);
  // Videodatei einmal beim CDN abrufen, damit sie dort bereitliegt, wenn Instagram sie holt
  await waitCdn(url);
  // Ein Verarbeitungsfehler bei Instagram ist oft nur vorübergehend (bei uns am 7.11.) – einmal neu versuchen
  // Zweiter Versuch über jsDelivr statt GitHub Pages: am 12.12. holte Instagram die Pages-Datei nicht (ERROR), jsDelivr ging sofort
  for (let attempt = 1; ; attempt++) {
    const vurl = attempt === 1 ? url : cdnUrl(post, file);
    if (attempt > 1 && vurl !== url) await waitCdn(vurl);
    const container = await call(`${IG_USER_ID}/media`, { media_type: 'REELS', video_url: vurl, caption: fullCaption(post, musicFile), share_to_feed: String(feed) });
    try {
      await waitReady(container.id);
      return await publishContainer(post, container.id, 'REELS');
    } catch (e) {
      if (attempt >= 2 || !/Video-Verarbeitung: ERROR/.test(e.message)) throw e;
      console.error(`${e.message} – neuer Versuch in 30 Sekunden`);
      await sleep(30000);
    }
  }
}

// Karussell aus den Folien; mit videoSlide wird das 4:5-Video als zweite Folie eingefügt
async function publishCarousel(post, { videoSlide }) {
  const existing = await alreadyPosted(post, 'FEED');
  if (existing) return existing;
  const children = [];
  let withAlt = true;
  for (let i = 1; i <= post.slides.length; i++) {
    const params = { image_url: `${GITHUB_RAW_BASE}/out/${post.id}/${i}.jpg`, is_carousel_item: 'true' };
    let item;
    try {
      item = await call(`${IG_USER_ID}/media`, withAlt ? { ...params, alt_text: altText(post, post.slides[i - 1]) } : params);
    } catch (e) {
      // Falls Instagram die Bildbeschreibung bei Karussell-Folien nicht annimmt: ohne weitermachen
      if (!withAlt) throw e;
      withAlt = false;
      console.error(`Bildbeschreibung nicht angenommen (${e.message}), poste ohne`);
      item = await call(`${IG_USER_ID}/media`, params);
    }
    children.push(item.id);
    if (videoSlide && i === 1) {
      const vurl = mediaUrl(post, 'video-45.mp4');
      await waitCdn(vurl);
      const vid = await call(`${IG_USER_ID}/media`, { media_type: 'VIDEO', video_url: vurl, is_carousel_item: 'true' });
      await waitReady(vid.id);
      children.push(vid.id);
    }
  }
  const container = await call(`${IG_USER_ID}/media`, { media_type: 'CAROUSEL', children: children.join(','), caption: fullCaption(post, videoSlide ? 'video-music.json' : null) });
  await sleep(10000); // Instagram braucht kurz, um die Bilder zu verarbeiten
  if (videoSlide) await waitReady(container.id);
  return publishContainer(post, container.id, 'FEED');
}

// Aufruf:
//   node publish.js posts/<datei>.json            Format „bilder“: Karussell aus Fotos/Folien
//   node publish.js posts/<datei>.json --zusammen Format „zusammen“: Karussell mit dem echten Video als zweiter Folie
//   node publish.js posts/<datei>.json --video    Format „video“: echtes Video als Reel im Feed (video-reel.mp4)
//   node publish.js posts/<datei>.json --reel     zusätzlich das Folien-Reel (nur Reels-Tab), nach „bilder“ oder „zusammen“
(async () => {
  if (!IG_TOKEN) throw new Error(`${TOKEN_VAR} fehlt`);
  // Sicherheitsprüfung: nur posten, wenn der Schlüssel wirklich zu diesem Account gehört
  const me = await (await fetch(`${API}/me?fields=username&access_token=${IG_TOKEN}`)).json();
  if (me.username !== HANDLE.slice(1)) throw new Error(`Token gehört zu @${me.username || '?'}, nicht zu ${HANDLE}. Nichts gepostet.`);
  const post = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
  const has = flag => process.argv.includes(flag);
  if (has('--reel')) {
    const id = await publishReel(post, { file: 'reel.mp4', musicFile: 'music.json', feed: false });
    logPost(post, { reelMediaId: id });
    console.log(`Folien-Reel veröffentlicht: ${post.id} (Media-ID ${id})`);
  } else if (has('--video')) {
    const id = await publishReel(post, { file: 'video-reel.mp4', musicFile: 'video-music.json', feed: true });
    logPost(post, { mediaId: id, format: 'video' });
    console.log(`Video-Reel veröffentlicht: ${post.id} (Media-ID ${id})`);
  } else {
    const format = has('--zusammen') ? 'zusammen' : 'bilder';
    const id = await publishCarousel(post, { videoSlide: format === 'zusammen' });
    logPost(post, { mediaId: id, format });
    console.log(`Karussell (${format}) veröffentlicht: ${post.id} (Media-ID ${id})`);
  }
})().catch(e => { console.error(e.message); process.exit(1); });
