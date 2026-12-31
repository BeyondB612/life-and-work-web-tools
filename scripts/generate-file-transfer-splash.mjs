import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
import zlib from 'node:zlib';
import { FILE_TRANSFER_SPLASH_SPECS } from '../src/lib/file-transfer-splash.ts';

const require = createRequire(import.meta.url);
const { ImageResponse } = require('next/dist/compiled/@vercel/og/index.node.js');

const ROOT_DIR = path.resolve(import.meta.dirname, '..');
const ICON_SVG_PATH = path.join(ROOT_DIR, 'public', 'temp-file-transfer', 'icons', 'icon.svg');
const APPLE_TOUCH_ICON_PATH = path.join(
  ROOT_DIR,
  'public',
  'temp-file-transfer',
  'icons',
  'apple-touch-icon.png'
);
const SPLASH_DIR = path.join(ROOT_DIR, 'public', 'temp-file-transfer', 'splash');

// Matches #090d16 used in layout.tsx, globals.css, and manifest.webmanifest
const BG_RGB = [9, 13, 22];

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function decodeRgbaPng(buf) {
  let pos = 8;
  let width = 0;
  let height = 0;
  const idats = [];

  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString('ascii', pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
    } else if (type === 'IDAT') {
      idats.push(data);
    }
    pos += 12 + len;
  }

  const raw = zlib.inflateSync(Buffer.concat(idats));
  const stride = width * 4;
  const pixels = Buffer.alloc(width * height * 4);
  const paeth = (a, b, c) => {
    const p = a + b - c;
    const pa = Math.abs(p - a);
    const pb = Math.abs(p - b);
    const pc = Math.abs(p - c);
    return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
  };

  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const rowIn = y * (stride + 1) + 1;
    const rowOut = y * stride;
    for (let x = 0; x < stride; x++) {
      const val = raw[rowIn + x];
      const a = x >= 4 ? pixels[rowOut + x - 4] : 0;
      const b = y > 0 ? pixels[rowOut - stride + x] : 0;
      const c = x >= 4 && y > 0 ? pixels[rowOut - stride + x - 4] : 0;
      let out = val;
      if (filter === 1) out = (val + a) & 0xff;
      else if (filter === 2) out = (val + b) & 0xff;
      else if (filter === 3) out = (val + ((a + b) >> 1)) & 0xff;
      else if (filter === 4) out = (val + paeth(a, b, c)) & 0xff;
      pixels[rowOut + x] = out;
    }
  }

  return { width, height, pixels };
}

/**
 * Composites an RGBA stamp centered onto an opaque RGB canvas of exact size WxH
 * and encodes a compact 8-bit RGB PNG (colorType 2, zero alpha channel for iOS).
 */
function encodeOpaqueRgbPng(width, height, bgRgb, stamp) {
  const stride = width * 3;
  const raw = Buffer.alloc((stride + 1) * height);
  const ox = Math.floor((width - stamp.width) / 2);
  const oy = Math.floor((height - stamp.height) / 2);
  const [br, bg, bb] = bgRgb;

  const prevRow = Buffer.alloc(stride);
  const currRow = Buffer.alloc(stride);

  for (let y = 0; y < height; y++) {
    const rowOff = y * (stride + 1);
    const inStampY = y >= oy && y < oy + stamp.height;

    if (!inStampY && y > 0 && y !== oy + stamp.height) {
      // Identical to previous solid background row -> Up filter is all zeroes
      raw[rowOff] = 2;
      continue;
    }

    for (let x = 0; x < width; x++) {
      let r = br;
      let g = bg;
      let b = bb;
      if (inStampY && x >= ox && x < ox + stamp.width) {
        const si = ((y - oy) * stamp.width + (x - ox)) * 4;
        const a = stamp.pixels[si + 3] / 255;
        r = Math.round(stamp.pixels[si] * a + br * (1 - a));
        g = Math.round(stamp.pixels[si + 1] * a + bg * (1 - a));
        b = Math.round(stamp.pixels[si + 2] * a + bb * (1 - a));
      }
      const p = x * 3;
      currRow[p] = r;
      currRow[p + 1] = g;
      currRow[p + 2] = b;
    }

    if (y === 0) {
      // Sub filter on row 0 compresses solid runs cleanly
      raw[rowOff] = 1;
      for (let i = 0; i < stride; i++) {
        const left = i >= 3 ? currRow[i - 3] : 0;
        raw[rowOff + 1 + i] = (currRow[i] - left) & 0xff;
      }
    } else if (!inStampY) {
      // Row immediately after stamp -> Up filter returns to solid background cleanly
      raw[rowOff] = 2;
      for (let i = 0; i < stride; i++) {
        raw[rowOff + 1 + i] = (currRow[i] - prevRow[i]) & 0xff;
      }
    } else {
      // Sub filter inside stamp region
      raw[rowOff] = 1;
      for (let i = 0; i < stride; i++) {
        const left = i >= 3 ? currRow[i - 3] : 0;
        raw[rowOff + 1 + i] = (currRow[i] - left) & 0xff;
      }
    }

    currRow.copy(prevRow);
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // 8-bit depth
  ihdr[9] = 2; // RGB (opaque, no alpha)
  const idat = zlib.deflateSync(raw, { level: 9 });

  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

async function renderSplashStamp(svgDataUri, dpr) {
  const scale = dpr === 3 ? 1.5 : 1;
  const width = Math.round(360 * scale);
  const height = Math.round(320 * scale);
  const iconSize = Math.round(160 * scale);
  const titleSize = Math.round(30 * scale);
  const subSize = Math.round(15 * scale);

  const response = new ImageResponse(
    {
      type: 'div',
      props: {
        style: {
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#090d16',
        },
        children: [
          {
            type: 'img',
            props: {
              src: svgDataUri,
              width: iconSize,
              height: iconSize,
            },
          },
          {
            type: 'div',
            props: {
              style: {
                marginTop: `${Math.round(24 * scale)}px`,
                fontSize: `${titleSize}px`,
                fontWeight: 700,
                color: '#f8fafc',
                letterSpacing: '-0.02em',
              },
              children: 'File Transfer',
            },
          },
          {
            type: 'div',
            props: {
              style: {
                marginTop: `${Math.round(8 * scale)}px`,
                fontSize: `${subSize}px`,
                fontWeight: 600,
                color: '#34d399',
                letterSpacing: '0.1em',
              },
              children: 'END-TO-END ENCRYPTED',
            },
          },
        ],
      },
    },
    { width, height }
  );

  return decodeRgbaPng(Buffer.from(await response.arrayBuffer()));
}

async function renderAppleTouchIcon(svgDataUri) {
  // Full-bleed opaque 180x180 icon for iOS Home Screen (iOS applies its own squircle mask)
  const response = new ImageResponse(
    {
      type: 'div',
      props: {
        style: {
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#090d16',
        },
        children: [
          {
            type: 'img',
            props: {
              src: svgDataUri,
              width: 180,
              height: 180,
            },
          },
        ],
      },
    },
    { width: 180, height: 180 }
  );

  const stamp = decodeRgbaPng(Buffer.from(await response.arrayBuffer()));
  return encodeOpaqueRgbPng(180, 180, BG_RGB, stamp);
}

async function main() {
  const svgRaw = await readFile(ICON_SVG_PATH, 'utf8');
  const svgDataUri = `data:image/svg+xml;base64,${Buffer.from(svgRaw).toString('base64')}`;

  await mkdir(SPLASH_DIR, { recursive: true });

  // 1. Generate opaque 180x180 apple-touch-icon.png
  const touchIcon = await renderAppleTouchIcon(svgDataUri);
  await writeFile(APPLE_TOUCH_ICON_PATH, touchIcon);
  console.log(`Generated apple-touch-icon.png (180x180, ${touchIcon.length} bytes)`);

  // 2. Render one crisp stamp per DPR and composite onto every exact iOS screen size
  const stamps = new Map();
  stamps.set(2, await renderSplashStamp(svgDataUri, 2));
  stamps.set(3, await renderSplashStamp(svgDataUri, 3));

  let totalBytes = 0;
  for (const spec of FILE_TRANSFER_SPLASH_SPECS) {
    const stamp = stamps.get(spec.dpr);
    const png = encodeOpaqueRgbPng(spec.pixelWidth, spec.pixelHeight, BG_RGB, stamp);
    await writeFile(path.join(SPLASH_DIR, spec.fileName), png);
    totalBytes += png.length;
  }

  console.log(
    `Generated ${FILE_TRANSFER_SPLASH_SPECS.length} iOS splash screens (${(totalBytes / 1024).toFixed(1)} KB total)`
  );
}

await main();
