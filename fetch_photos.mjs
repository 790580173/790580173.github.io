import { mkdirSync, existsSync, readdirSync, copyFileSync, writeFileSync, readFileSync } from 'node:fs';

const N = 11;
const urls = [
  'https://vkj5sj-ip-59-175-200-54.tunnelmole.net',
  'https://xmas-790580173-71a9.loca.lt',
];

const isJpg = (b) => b && b.length > 2000 && b[0] === 0xff && b[1] === 0xd8;

mkdirSync('_site/photos', { recursive: true });

let have = 0;
if (existsSync('photos')) {
  for (const f of readdirSync('photos')) {
    if (!/^photo-\d+\.jpg$/.test(f)) continue;
    try {
      const b = readFileSync(`photos/${f}`);
      if (isJpg(b)) {
        copyFileSync(`photos/${f}`, `_site/photos/${f}`);
        have++;
      }
    } catch {}
  }
}

let log = `repo_have=${have}\n`;

if (have < N) {
  const lines = [];
  for (let i = 1; i <= N; i++) {
    const n = String(i).padStart(2, '0');
    const out = `_site/photos/photo-${n}.jpg`;
    let ok = false;
    for (const base of urls) {
      const u = `${base}/photo-${n}.jpg`;
      const t0 = Date.now();
      try {
        const r = await fetch(u, { signal: AbortSignal.timeout(60000) });
        const buf = Buffer.from(await r.arrayBuffer());
        const good = isJpg(buf);
        lines.push(`${n} ${base} status=${r.status} bytes=${buf.length} jpg=${good} ms=${Date.now() - t0}`);
        if (r.ok && good) {
          writeFileSync(out, buf);
          ok = true;
          break;
        }
      } catch (e) {
        lines.push(`${n} ${base} ERROR ${e && e.name}: ${e && e.message} ms=${Date.now() - t0}`);
      }
    }
    if (!ok) lines.push(`${n} FAILED`);
  }
  log += lines.join('\n') + '\n';
}

let count = 0;
for (const f of readdirSync('_site/photos')) {
  if (!/^photo-\d+\.jpg$/.test(f)) continue;
  try {
    if (isJpg(readFileSync(`_site/photos/${f}`))) count++;
  } catch {}
}

log += `RESULT count=${count}\n`;
writeFileSync('photo-fetch-status.txt', log);
console.log(log);
if (count < N) process.exit(1);
