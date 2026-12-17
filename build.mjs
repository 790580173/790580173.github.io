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
  [
    '<h1 id="display-line1" class="title-line">Merry</h1><h1 id="display-line2" class="title-line">Christmas</h1>',
    '<h1 id="display-line1" class="title-line">我和琪琪宝宝的</h1><h1 id="display-line2" class="title-line">圣诞树</h1>',
  ],
  [
    'document.getElementById(\'input-line1\').value="Merry"; document.getElementById(\'input-line2\').value="Christmas"; applyTextConfig("style1","Merry","Christmas",100,"#fceea7");',
    'document.getElementById(\'input-line1\').value="我和琪琪宝宝的"; document.getElementById(\'input-line2\').value="圣诞树"; applyTextConfig("style1","我和琪琪宝宝的","圣诞树",100,"#fceea7");',
  ],
];

for (const [from, to] of replacements) {
  if (!html.includes(from)) {
    console.error('pattern not found in upstream html: ' + from.slice(0, 80));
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
