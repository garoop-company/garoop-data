// 各サイトの scripts/og-images.json を組版する。書き出したファイルを各サイトで静的配信する。
import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = fileURLToPath(new URL("../", import.meta.url));
const assets = process.env.GAROOP_DATA || join(root, "public");
const fonts = {
  title: ["Hiragino Sans", 760, "ヒラギノ角ゴシック W8.ttc"],
  name: ["Hiragino Sans", 740, "ヒラギノ角ゴシック W7.ttc"],
  body: ["Hiragino Sans", 620, "ヒラギノ角ゴシック W6.ttc"],
  url: ["Avenir Next", 600, "Avenir Next.ttc"],
};
for (const font of Object.values(fonts)) {
  font[2] = join("/System/Library/Fonts", font[2]);
  await access(font[2]);
}

const mascot = await sharp(join(assets, "garuchan_stand.webp"))
  .trim({ threshold: 1 }).resize({ height: 476 }).png().toBuffer({ resolveWithObject: true });
const escape = s => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

// 改行位置は原稿どおり。長い行に合わせて段落全体を縮小し、読めない大きさなら書き出さない。
async function typeset(text, style, color, size, min, maxWidth) {
  const [face, weight, fontfile] = fonts[style];
  const lines = text.split("\n");
  if (lines.length > (style === "body" ? 3 : 1)) throw Error(`行数超過: ${text}`);
  while (size >= min) {
    const rows = await Promise.all(lines.map(line => sharp({
      text: { text: `<span weight="${weight}" foreground="${color}">${escape(line)}</span>`, rgba: true,
        font: `${face} ${size}`, fontfile },
    }).png().toBuffer({ resolveWithObject: true })));
    const width = Math.max(...rows.map(row => row.info.width));
    if (width <= maxWidth) return rows;
    size = Math.min(size - 1, Math.floor(size * maxWidth / width));
  }
  throw Error(`文字幅超過: ${text}`);
}

async function render({ name, bg, accent, title, sub, url }) {
  const x = 72;
  const [brand] = await typeset(name, "name", accent, 44, 32, 595);
  const [headline] = await typeset(title, "title", "#242433", 96, 59, 614);
  const body = await typeset(sub, "body", "#464657", 36, 31, 634);
  const [link] = url ? await typeset(url, "url", accent, 27, 22, 600) : [];
  const background = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2=".28" y2="1">
        <stop stop-color="${bg}"/><stop offset="1" stop-color="#fff" stop-opacity=".84" />
      </linearGradient>
      <radialGradient id="floor"><stop stop-color="#72374c" stop-opacity=".16"/><stop offset="1" stop-color="#72374c" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="1200" height="630" fill="${bg}"/><rect width="1200" height="630" fill="url(#bg)"/>
    <g fill="#fff" opacity=".52">
      <circle cx="978" cy="312" r="289"/><circle cx="576" cy="-71" r="151"/><circle cx="78" cy="656" r="167"/>
    </g>
    <ellipse cx="944" cy="548" rx="173" ry="17" fill="url(#floor)"/>
    <g transform="translate(70 64) rotate(-14 28 26)" fill="${accent}">
      <ellipse cx="7" cy="19" rx="6" ry="8.5" transform="rotate(-21 7 19)"/>
      <ellipse cx="20" cy="10" rx="6.4" ry="9.4" transform="rotate(-7 20 10)"/>
      <ellipse cx="36" cy="10" rx="6.4" ry="9.4" transform="rotate(7 36 10)"/>
      <ellipse cx="49" cy="19" rx="6" ry="8.5" transform="rotate(21 49 19)"/>
      <path d="M28 22C21 22 8 35 8 42C8 53 19 50 24 48Q28 47 32 48C37 50 48 53 48 42C48 35 35 22 28 22Z"/>
    </g>
    ${link ? `<rect x="70" y="512" width="${link.info.width + 48}" height="56" rx="28" fill="white" fill-opacity=".92"/>` : ""}
  </svg>`);
  const layer = ({ data, info }, left, center) => ({ input: data, left, top: Math.round(center - info.height / 2) });
  const center = link ? 313 : 352;
  const first = center - (body.length - 1) * 29;
  return sharp(background).composite([
    layer(brand, 143, 91),
    layer(headline, x, first - 48),
    ...body.map((line, i) => layer(line, x + 2, first + 66 + i * 58)),
    ...(link ? [layer(link, 94, 540)] : []),
    layer(mascot, 944 - Math.round(mascot.info.width / 2), 315),
  ]).png().toBuffer();
}

// 既存のサイト・ブログから参照されている公開 URL は変えない。
async function exportBanners(destination) {
  const sites = {
    studio: "kids_web", training: "garoop_school", land: "garoop_land",
    novel: "garoop_novel", baby: "garoop_baby", pay: "garoop-pay",
  };
  for (const [id, repo] of Object.entries(sites)) {
    const home = await readFile(resolve(root, "..", repo, "public/og/home.png"));
    for (const [width, height] of [[1200, 630], [1024, 500]]) {
      const size = `${width}x${height}`;
      const dir = join(destination, size);
      await mkdir(dir, { recursive: true });
      const base = join(dir, `garoop-${id}-${size}`);
      // 1024×500 は上下の背景だけを詰め、文字やガルちゃんの縦横比を保つ。
      const png = width === 1200 ? home : await sharp(home).resize(width, height).png().toBuffer();
      await writeFile(base + ".png", png);
      await sharp(png).webp({ quality: 92, smartSubsample: true }).toFile(base + ".webp");
      console.log(base);
    }
  }
}

const [configPath, dest] = process.argv.slice(2);
if (configPath === "--banners") {
  await exportBanners(dest || join(root, "public/garoop-asset/resized"));
} else {
  const file = configPath || join(root, "scripts/og-images.json");
  const config = JSON.parse(await readFile(file, "utf8"));
  for (const [items, dir, format] of [[config.images, config.out, "png"], [config.banners, config.bannerOut, "webp"]]) {
    if (!items) continue;
    const out = dest || resolve(dirname(file), dir);
    await mkdir(out, { recursive: true });
    for (const spec of items) {
      const path = join(out, spec.slug + "." + format);
      const png = await render({ ...config, ...spec });
      const output = sharp(png).removeAlpha();
      if (format === "webp") output.webp({ quality: 92, smartSubsample: true });
      await output.toFile(path);
      console.log(path);
    }
  }
}
