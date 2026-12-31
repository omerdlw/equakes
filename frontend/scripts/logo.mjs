import { readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";

const PAGE = "#0a0a0a";
const INK = "#fafafa";

const source = await readFile("src/design/primitives/logo.tsx", "utf8");
const viewBox = /LOGO_VIEWBOX = "([^"]+)"/.exec(source)?.[1];
const stroke = /LOGO_STROKE = ([\d.]+)/.exec(source)?.[1];
const frame = /LOGO_FRAME =\s*"([^"]+)"/.exec(source)?.[1];
const lines = /LOGO_LINES =\s*"([^"]+)"/.exec(source)?.[1];
if (!viewBox || !stroke || !frame || !lines)
  throw new Error(
    "LOGO_VIEWBOX / LOGO_STROKE / LOGO_FRAME / LOGO_LINES not found",
  );

function svg({ radius = 16, inset = 14 } = {}) {
  const size = 64 - inset * 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="${radius}" fill="${PAGE}"/><svg x="${inset}" y="${inset}" width="${size}" height="${size}" viewBox="${viewBox}"><g fill="none" stroke="${INK}" stroke-width="${stroke}"><path d="${frame}"/><path d="${lines}" stroke-linecap="round"/></g></svg></svg>`;
}

const png = (markup, px) =>
  sharp(Buffer.from(markup), { density: 72 * (px / 64) })
    .resize(px, px)
    .png()
    .toBuffer();

await writeFile("src/app/icon.svg", svg());
await writeFile("src/app/apple-icon.png", await png(svg({ radius: 0 }), 180));
await writeFile("public/icons/icon-192.png", await png(svg(), 192));
await writeFile("public/icons/icon-512.png", await png(svg(), 512));
await writeFile(
  "public/icons/maskable-512.png",
  await png(svg({ radius: 0, inset: 20 }), 512),
);

const ico32 = await png(svg(), 32);
const header = Buffer.alloc(22);
header.writeUInt16LE(0, 0);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(1, 4);
header.writeUInt8(32, 6);
header.writeUInt8(32, 7);
header.writeUInt16LE(1, 10);
header.writeUInt16LE(32, 12);
header.writeUInt32LE(ico32.length, 14);
header.writeUInt32LE(22, 18);
await writeFile("src/app/favicon.ico", Buffer.concat([header, ico32]));

console.log("icons written");
