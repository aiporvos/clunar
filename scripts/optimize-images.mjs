// Optimiza las imágenes del blog sin cambiar sus URLs.
// - Portadas (coverImage del frontmatter): mismo archivo y formato, a 1600 px de ancho como máximo
//   (PNG con paleta o JPEG mozjpeg), y al lado una versión .webp (1600 px) y otra -800.webp para tarjetas.
//   Las rutas con WebP quedan en src/data/cover-webp.json; los componentes usan <picture> solo si están ahí.
// - cover-og.png, cover-ig.jpg, slides y blog-*.jpg: mismas dimensiones y nombre, recomprimidos.
// Idempotente: los PNG que ya tienen paleta y los JPEG chicos se saltean.
// Uso: node scripts/optimize-images.mjs
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const pub = path.join(root, 'public');
const postsDir = path.join(root, 'src/content/posts');
const manifestPath = path.join(root, 'src/data/cover-webp.json');

const covers = new Set();
for (const f of fs.readdirSync(postsDir)) {
  const m = fs.readFileSync(path.join(postsDir, f), 'utf8').match(/^coverImage:\s*['"]?([^'"\n]+)['"]?/m);
  if (m) covers.add(m[1].trim());
}

const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const files = walk(path.join(pub, 'images')).filter((f) => /\.(png|jpe?g)$/i.test(f) && !f.includes(`${path.sep}marca${path.sep}`) && !f.endsWith('logo-vdg.png'));

const report = [];
const manifest = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : {};

async function recompress(file, { maxWidth } = {}) {
  const before = fs.statSync(file).size;
  const meta = await sharp(file).metadata();
  const isPng = /\.png$/i.test(file);
  if (isPng && meta.paletteBitDepth) return { before, after: before, meta, skipped: true };
  if (!isPng && before < 250_000) return { before, after: before, meta, skipped: true };
  let s = sharp(file);
  if (maxWidth && meta.width > maxWidth) s = s.resize({ width: maxWidth });
  const buf = isPng
    ? await s.png({ palette: true, quality: 90, effort: 10, dither: 1 }).toBuffer()
    : await s.jpeg({ quality: 82, mozjpeg: true }).toBuffer();
  if (buf.length < before * 0.9) fs.writeFileSync(file, buf);
  const after = fs.statSync(file).size;
  const m2 = await sharp(file).metadata();
  return { before, after, meta, w: m2.width, h: m2.height };
}

for (const file of files) {
  const url = '/' + path.relative(pub, file).split(path.sep).join('/');
  const isCover = covers.has(url);
  const r = await recompress(file, { maxWidth: isCover ? 1600 : undefined });
  if (isCover) {
    const webp = url.replace(/\.(png|jpe?g)$/i, '.webp');
    const webp800 = url.replace(/\.(png|jpe?g)$/i, '-800.webp');
    const src = sharp(file);
    const { width } = await src.metadata();
    await sharp(file).resize({ width: Math.min(1600, width) }).webp({ quality: 82, effort: 6 }).toFile(path.join(pub, webp));
    await sharp(file).resize({ width: Math.min(800, width) }).webp({ quality: 80, effort: 6 }).toFile(path.join(pub, webp800));
    manifest[url] = { webp, webp800, width: Math.min(1600, width) };
    r.webp = fs.statSync(path.join(pub, webp)).size;
    r.webp800 = fs.statSync(path.join(pub, webp800)).size;
  }
  report.push({ url, ...r, origW: r.meta.width, origH: r.meta.height, meta: undefined });
}

fs.writeFileSync(manifestPath, JSON.stringify(Object.fromEntries(Object.entries(manifest).sort()), null, 2) + '\n');
report.sort((a, b) => b.before - a.before);
fs.writeFileSync(path.join(root, '.image-report.json'), JSON.stringify(report, null, 2));
const tot = report.reduce((a, r) => [a[0] + r.before, a[1] + r.after], [0, 0]);
console.log(`files ${report.length}  before ${(tot[0] / 1e6).toFixed(1)} MB  after ${(tot[1] / 1e6).toFixed(1)} MB  covers ${Object.keys(manifest).length}`);
