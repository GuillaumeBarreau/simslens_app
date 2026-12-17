/**
 * Tables de butin communautaires de WoW Forever, utilisées en contrôle croisé
 * des données Wowhead (voir docs/game-versions/forever.md, « Sources »).
 *
 * Chaque extracteur rend [{ bossSlug, items: [{ id: number|null, name }] }] à
 * partir du HTML de la page, sans exécuter de code de la page. Ces pages ne
 * sont pas des API : un changement de mise en page casse l'extracteur, et le
 * script de construction le signale (source vide) au lieu d'inventer.
 */

const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

function decodeHtml(text) {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&#x27;|&rsquo;|’/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

function slugify(text) {
  return decodeHtml(text)
    .toLowerCase()
    .replace(/'/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

const CLASS_SUFFIX =
  / (Warrior|Paladin|Hunter|Rogue|Priest|Shaman|Mage|Warlock|Druid)(, (Warrior|Paladin|Hunter|Rogue|Priest|Shaman|Mage|Warlock|Druid))*$/;

/**
 * Coachcarry : une section <h2 id="slug-du-boss"> par boss, puis un tableau
 * dont chaque ligne lie la fiche Wowhead (wowhead.com/forever/item=<id>).
 */
function parseCoachcarry(html) {
  const bosses = [];
  let current = null;
  for (const m of html.matchAll(/<h2 id="([^"]+)">([^<]+)|<tr[^>]*>([\s\S]*?)<\/tr>/g)) {
    if (m[1]) {
      current = { bossSlug: m[1], items: [] };
      bosses.push(current);
      continue;
    }
    if (!current) continue;
    const link = m[3].match(/wowhead\.com\/forever\/item=(\d+)[^"]*"[^>]*>([^<]+)<\/a>/);
    if (!link) continue;
    current.items.push({
      id: Number(link[1]),
      name: decodeHtml(link[2]).replace(CLASS_SUFFIX, ''),
    });
  }
  return bosses.filter((b) => b.items.length > 0);
}

/** LootGuard : données de page `initialLoot:[{slug, items:[{item_id, name}]}]`. */
function parseLootguard(html) {
  const marker = 'initialLoot:';
  const start = html.indexOf(marker);
  if (start < 0) return [];
  let i = start + marker.length;
  const from = i;
  let depth = 0;
  for (; i < html.length; i++) {
    const c = html[i];
    if (c === '"') {
      i++;
      while (i < html.length && html[i] !== '"') {
        if (html[i] === '\\') i++;
        i++;
      }
      continue;
    }
    if (c === '[' || c === '{') depth++;
    if (c === ']' || c === '}') {
      depth--;
      if (depth === 0) break;
    }
  }
  // Littéral JS → JSON : clés sans guillemets.
  const literal = html.slice(from, i + 1).replace(/([{,])([A-Za-z_$][\w$]*):/g, '$1"$2":');
  const data = JSON.parse(literal);
  return data.map((b) => ({
    bossSlug: b.slug,
    items: (b.items || []).map((it) => ({ id: Number(it.item_id), name: decodeHtml(it.name) })),
  }));
}

/** wowtbc.gg : en-têtes de boss et noms d'objets, sans id. */
function parseWowtbc(html) {
  const bosses = [];
  let current = null;
  for (const m of html.matchAll(
    /database__boss__wrapper__header">([^<]+)|>([^<>]+)<\/div><div class="database__item__slot">/g,
  )) {
    if (m[1]) {
      current = { bossSlug: slugify(m[1]), items: [] };
      bosses.push(current);
    } else if (current) {
      current.items.push({ id: null, name: decodeHtml(m[2]) });
    }
  }
  return bosses;
}

/**
 * Method : une seule page pour les trois raids, un tableau par boss repéré par
 * `aria-labelledby="forever-raid-loot-<raid>-<n>-<boss>-heading"`. Le raid lu
 * est celui du fragment de l'URL (…#the-barrow-deeps). La section « trash »
 * porte le butin hors boss.
 */
function parseMethod(html, url = '') {
  const raid = url.split('#')[1];
  if (!raid) throw new Error('method : fragment de raid attendu dans l’URL (…#hyjal-summit)');
  const bosses = [];
  const tables =
    /<table[^>]*aria-labelledby="forever-raid-loot-([a-z0-9-]+)-heading"[^>]*>([\s\S]*?)<\/table>/g;
  for (const m of html.matchAll(tables)) {
    const section = m[1].match(new RegExp(`^${raid}-\\d+-(.+)$`));
    if (!section) continue;
    const items = [
      ...m[2].matchAll(/wowhead\.com\/forever\/item=(\d+)[^"]*"[^>]*>([^<]+)<\/a>/g),
    ].map((link) => ({ id: Number(link[1]), name: decodeHtml(link[2]) }));
    if (items.length > 0) bosses.push({ bossSlug: section[1], items });
  }
  return bosses;
}

const PARSERS = {
  coachcarry: parseCoachcarry,
  lootguard: parseLootguard,
  wowtbc: parseWowtbc,
  method: parseMethod,
};

async function fetchSource(name, url, { fetchImpl = fetch } = {}) {
  const res = await fetchImpl(url, { headers: { 'User-Agent': BROWSER_UA } });
  if (!res.ok) throw new Error(`${name} ${url}: HTTP ${res.status}`);
  return PARSERS[name](await res.text(), url);
}

module.exports = {
  parseCoachcarry,
  parseLootguard,
  parseWowtbc,
  parseMethod,
  fetchSource,
  slugify,
  decodeHtml,
  PARSERS,
};
