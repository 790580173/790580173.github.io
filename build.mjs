import fs from 'node:fs';

const [, , inFile, outDir] = process.argv;
if (!inFile || !outDir) {
  console.error('usage: node build.mjs <raw.html> <outDir>');
  process.exit(1);
}

let html = fs.readFileSync(inFile, 'utf8');

const replacements = [
  [
    'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
    './hand_landmarker.task',
  ],
  [
    'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/wasm',
    './wasm',
  ],
  [
    "} catch (e) { console.warn('hand model failed', e); }",
    "} catch (e) { console.warn('hand model failed', e); window.__modelError = String((e && e.message) || e); const gh = document.getElementById('gesture-hint'); if (gh) gh.innerText = '手势模型加载失败：' + window.__modelError; }",
  ],
];

for (const [from, to] of replacements) {
  if (!html.includes(from)) {
    console.error('pattern not found in upstream html: ' + from);
    process.exit(2);
  }
  html = html.split(from).join(to);
}

// Embed preset photos on the tree (served from ./photos/photo-NN.jpg)
const photoCount = parseInt(process.env.PHOTO_COUNT || '0', 10);
if (photoCount > 0) {
  const marker = "createPhotoTexture(c.toDataURL(),'default');}";
  if (!html.includes(marker)) {
    console.error('photo marker not found in upstream html');
    process.exit(3);
  }
  const calls = Array.from({ length: photoCount }, (_, i) => {
    const n = String(i + 1).padStart(2, '0');
    return `createPhotoTexture('./photos/photo-${n}.jpg','preset-${n}');`;
  }).join('');
  html = html.split(marker).join(calls + '}');
}

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(outDir + '/index.html', html);
console.log('built index.html, length=' + html.length + ', photos=' + photoCount);
