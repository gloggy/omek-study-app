// Generates the PWA icons from one inline SVG. Run: node scripts/generate-icons.mjs
import fs from "node:fs";
import sharp from "sharp";

const wave = (() => {
  let d = "";
  for (let i = 0; i <= 80; i++) {
    const u = i / 80;
    const x = 116 + 280 * u;
    const y = 256 - 84 * Math.sin(2 * Math.PI * 1.5 * u) * (0.45 + 0.55 * Math.sin(Math.PI * u));
    d += `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)} `;
  }
  return d;
})();

const svg = (radius) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#6b8cff"/>
      <stop offset="1" stop-color="#3fd6c0"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="${radius}" fill="#0c0f1d"/>
  <rect width="512" height="512" rx="${radius}" fill="url(#g)"/>
  <circle cx="256" cy="256" r="168" fill="none" stroke="rgba(12,15,29,.16)" stroke-width="14"/>
  <circle cx="256" cy="256" r="112" fill="none" stroke="rgba(12,15,29,.16)" stroke-width="14"/>
  <path d="${wave}" fill="none" stroke="#0c0f1d" stroke-width="30" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

const out = "public/icons";
fs.writeFileSync(`${out}/favicon.svg`, svg(112));
const jobs = [
  ["icon-192.png", 192, 42],
  ["icon-512.png", 512, 112],
  ["maskable-512.png", 512, 0],
  ["apple-touch-icon.png", 180, 0],
];
for (const [name, size, radius] of jobs) {
  await sharp(Buffer.from(svg(radius))).resize(size, size).png().toFile(`${out}/${name}`);
  console.log("wrote", name);
}
