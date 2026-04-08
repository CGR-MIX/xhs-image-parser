import fs from 'fs';
import path from 'path';

const url = process.env.XHS_URL;
const maxImages = parseInt(process.env.MAX_IMAGES || '12', 10);

if (!url) {
  console.error('Missing URL');
  process.exit(1);
}

const outputDir = path.resolve('output');
fs.mkdirSync(outputDir, { recursive: true });

function extract(html) {
  const patterns = [
    /https:\/\/sns-webpic-qc\.xhscdn\.com\/[^\s"'<>]+/g,
    /https:\/\/ci\.xhscdn\.com\/[^\s"'<>]+/g,
    /https:\/\/sns-img-qc\.xhscdn\.com\/[^\s"'<>]+/g,
    /https:\/\/[^"'<>\s]*xhscdn\.com\/[^"'<>\s]+/g
  ];

  const set = new Set();
  for (const p of patterns) {
    const m = html.match(p) || [];
    for (const u of m) set.add(u.replace(/\\u002F/g, '/'));
  }
  return [...set].slice(0, maxImages);
}

const res = await fetch(url, {
  headers: {
    'User-Agent': 'Mozilla/5.0',
    'Referer': 'https://www.xiaohongshu.com/'
  }
});

const html = await res.text();
const images = extract(html);

const meta = {
  inputUrl: url,
  finalUrl: res.url,
  count: images.length,
  images
};

fs.writeFileSync(path.join(outputDir, 'result.json'), JSON.stringify(meta, null, 2));

let i = 0;
for (const img of images) {
  try {
    const r = await fetch(img);
    const buf = Buffer.from(await r.arrayBuffer());
    const ext = img.split('.').pop().split('?')[0];
    const file = `image_${++i}.${ext}`;
    fs.writeFileSync(path.join(outputDir, file), buf);
  } catch (e) {
    console.error('fail', img);
  }
}

console.log('done');
