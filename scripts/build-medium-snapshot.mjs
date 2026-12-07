// Gera public/docs/medium.json: snapshot dos artigos do Medium usados na
// "Biblioteca de conceitos". Serve de fallback quando o proxy RSS (rss2json)
// falha ou estoura o rate limit. O front busca este arquivo só em último caso.
//
// Uso: node scripts/build-medium-snapshot.mjs
import { writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const outFile = resolve(here, '../public/docs/medium.json');
const feed = 'https://medium.com/feed/@viniciuscarregosa26';
const proxy = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(feed)}`;

const ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36';

async function viaProxy() {
  const res = await fetch(proxy, { headers: { 'user-agent': ua } });
  if (!res.ok) throw new Error(`proxy ${res.status}`);
  const json = await res.json();
  if (json.status !== 'ok' || !Array.isArray(json.items)) throw new Error('proxy payload inválido');
  return json.items;
}

async function viaXml() {
  const res = await fetch(feed, { headers: { 'user-agent': ua } });
  if (!res.ok) throw new Error(`feed ${res.status}`);
  const xml = await res.text();
  const items = [];
  for (const block of xml.split('<item>').slice(1)) {
    const pick = (tag) => {
      const m = block.match(new RegExp(`<${tag}>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?</${tag}>`));
      return m ? m[1].trim() : '';
    };
    const content = pick('content:encoded');
    if (!content) continue;
    items.push({
      title: pick('title'),
      link: pick('link'),
      guid: pick('guid'),
      pubDate: new Date(pick('pubDate')).toISOString(),
      content,
    });
  }
  return items;
}

const items = await (async () => {
  try {
    const raw = await viaProxy();
    return raw.map((it) => ({ title: it.title, link: it.link, guid: it.guid, pubDate: it.pubDate, content: it.content }));
  } catch (error) {
    console.warn(`proxy indisponível (${error.message}); tentando o feed direto`);
    return viaXml();
  }
})();

await mkdir(dirname(outFile), { recursive: true });
await writeFile(outFile, JSON.stringify({ generatedAt: new Date().toISOString(), feed, items }, null, 2));
console.log(`${items.length} artigos gravados em ${outFile}`);
for (const it of items) console.log(` - ${it.title} (${Math.round(it.content.length / 1024)} KB)`);
