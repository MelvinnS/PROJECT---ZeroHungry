/**
 * Generator QR Code SVG murni (tanpa dependensi eksternal) untuk URI otpauth:// (ECC Level L).
 * Mendukung versi 1–10 byte mode (~271 byte UTF-8) yang cukup untuk semua URI TOTP.
 */

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i += 1) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i += 1) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(degree: number): Uint8Array {
  let poly = new Uint8Array([1]);
  for (let i = 0; i < degree; i += 1) {
    const next = new Uint8Array(poly.length + 1);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j += 1) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsRemainder(data: Uint8Array, ecCount: number): Uint8Array {
  const gen = rsGeneratorPoly(ecCount);
  const res = new Uint8Array(ecCount);
  for (let i = 0; i < data.length; i += 1) {
    const factor = data[i] ^ res[0];
    res.copyWithin(0, 1);
    res[ecCount - 1] = 0;
    for (let j = 0; j < ecCount; j += 1) {
      res[j] ^= gfMul(gen[j + 1], factor);
    }
  }
  return res;
}

// Tabel kapasitas EC Level L untuk Versi 1..10: [totalCodewords, ecPerBlock, blocks]
const VERSION_SPEC_L: Record<number, [number, number, number]> = {
  1: [26, 7, 1],
  2: [44, 10, 1],
  3: [70, 15, 1],
  4: [100, 20, 1],
  5: [134, 26, 1],
  6: [172, 18, 2],
  7: [196, 20, 2],
  8: [242, 24, 2],
  9: [292, 30, 2],
  10: [346, 18, 4],
};

const ALIGN_POS: Record<number, number[]> = {
  1: [],
  2: [6, 18],
  3: [6, 22],
  4: [6, 26],
  5: [6, 30],
  6: [6, 34],
  7: [6, 22, 38],
  8: [6, 24, 42],
  9: [6, 26, 46],
  10: [6, 28, 50],
};

function chooseVersion(byteLen: number): number {
  for (let v = 1; v <= 10; v += 1) {
    const [total, ecPerBlock, blocks] = VERSION_SPEC_L[v];
    const dataCw = total - ecPerBlock * blocks;
    const headerBits = v >= 10 ? 20 : 12;
    const capBytes = Math.floor((dataCw * 8 - headerBits) / 8);
    if (byteLen <= capBytes) return v;
  }
  return 10;
}

export function generateQrMatrix(text: string): boolean[][] {
  const bytes = new TextEncoder().encode(text);
  const ver = chooseVersion(bytes.length);
  const [totalCw, ecPerBlock, blocks] = VERSION_SPEC_L[ver];
  const dataCwCount = totalCw - ecPerBlock * blocks;

  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i -= 1) {
      bits.push((val >>> i) & 1);
    }
  };

  pushBits(0b0100, 4); // Byte mode
  pushBits(bytes.length, ver >= 10 ? 16 : 8);
  for (const b of bytes) pushBits(b, 8);
  const maxBits = dataCwCount * 8;
  for (let i = 0; i < 4 && bits.length < maxBits; i += 1) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);

  const dataCw = new Uint8Array(dataCwCount);
  for (let i = 0; i < dataCwCount; i += 1) {
    if (i * 8 < bits.length) {
      let byte = 0;
      for (let b = 0; b < 8; b += 1) byte = (byte << 1) | (bits[i * 8 + b] ?? 0);
      dataCw[i] = byte;
    } else {
      dataCw[i] = (i - Math.ceil(bits.length / 8)) % 2 === 0 ? 0xec : 0x11;
    }
  }

  const blockSize = Math.floor(dataCwCount / blocks);
  const extraBlocks = dataCwCount % blocks;
  const dataBlocks: Uint8Array[] = [];
  const ecBlocks: Uint8Array[] = [];
  let offset = 0;
  for (let b = 0; b < blocks; b += 1) {
    const len = blockSize + (b >= blocks - extraBlocks ? 1 : 0);
    const slice = dataCw.slice(offset, offset + len);
    offset += len;
    dataBlocks.push(slice);
    ecBlocks.push(rsRemainder(slice, ecPerBlock));
  }

  const finalBytes: number[] = [];
  const maxBlockLen = blockSize + (extraBlocks > 0 ? 1 : 0);
  for (let i = 0; i < maxBlockLen; i += 1) {
    for (let b = 0; b < blocks; b += 1) {
      if (i < dataBlocks[b].length) finalBytes.push(dataBlocks[b][i]);
    }
  }
  for (let i = 0; i < ecPerBlock; i += 1) {
    for (let b = 0; b < blocks; b += 1) {
      finalBytes.push(ecBlocks[b][i]);
    }
  }

  const size = ver * 4 + 17;
  const grid: (boolean | null)[][] = Array.from({ length: size }, () =>
    Array<boolean | null>(size).fill(null)
  );
  const isFunc: boolean[][] = Array.from({ length: size }, () =>
    Array<boolean>(size).fill(false)
  );

  const setFunc = (r: number, c: number, val: boolean) => {
    if (r >= 0 && r < size && c >= 0 && c < size) {
      grid[r][c] = val;
      isFunc[r][c] = true;
    }
  };

  const drawFinder = (r0: number, c0: number) => {
    for (let dr = -1; dr <= 7; dr += 1) {
      for (let dc = -1; dc <= 7; dc += 1) {
        const r = r0 + dr;
        const c = c0 + dc;
        if (r < 0 || r >= size || c < 0 || c >= size) continue;
        const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const onBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
        const inInner = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
        setFunc(r, c, inOuter && (onBorder || inInner));
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  for (let i = 8; i < size - 8; i += 1) {
    setFunc(6, i, i % 2 === 0);
    setFunc(i, 6, i % 2 === 0);
  }

  const align = ALIGN_POS[ver];
  for (const ar of align) {
    for (const ac of align) {
      if (isFunc[ar][ac]) continue;
      for (let dr = -2; dr <= 2; dr += 1) {
        for (let dc = -2; dc <= 2; dc += 1) {
          const onEdge = Math.max(Math.abs(dr), Math.abs(dc)) === 2;
          const isCenter = dr === 0 && dc === 0;
          setFunc(ar + dr, ac + dc, onEdge || isCenter);
        }
      }
    }
  }

  for (let i = 0; i < 9; i += 1) {
    if (i !== 6) {
      setFunc(8, i, false);
      setFunc(i, 8, false);
    }
  }
  for (let i = 0; i < 8; i += 1) {
    setFunc(8, size - 1 - i, false);
    setFunc(size - 1 - i, 8, false);
  }
  setFunc(size - 8, 8, true);

  // Place data bits (mask 0: (r + c) % 2 === 0)
  let bitIdx = 0;
  const totalBits = finalBytes.length * 8;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert += 1) {
      const upward = ((right + 1) & 2) === 0;
      const r = upward ? size - 1 - vert : vert;
      for (let j = 0; j < 2; j += 1) {
        const c = right - j;
        if (!isFunc[r][c]) {
          let bit = false;
          if (bitIdx < totalBits) {
            bit = ((finalBytes[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1) === 1;
            bitIdx += 1;
          }
          if ((r + c) % 2 === 0) bit = !bit;
          grid[r][c] = bit;
        }
      }
    }
  }

  // Format info for EC Level L (01) + Mask 0 (000) -> 111011111000100
  const formatBits = 0b111011111000100;
  for (let i = 0; i < 15; i += 1) {
    const bit = ((formatBits >>> i) & 1) === 1;
    if (i < 6) setFunc(i, 8, bit);
    else if (i < 8) setFunc(i + 1, 8, bit);
    else setFunc(size - 15 + i, 8, bit);

    if (i < 8) setFunc(8, size - 1 - i, bit);
    else if (i < 9) setFunc(8, 15 - i, bit);
    else setFunc(8, 14 - i, bit);
  }

  return grid.map((row) => row.map((cell) => Boolean(cell)));
}

export function renderQrSvgDataUrl(text: string): string {
  const matrix = generateQrMatrix(text);
  const n = matrix.length;
  const pad = 2;
  const vb = n + pad * 2;
  const rects: string[] = [];
  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      if (matrix[r][c]) {
        rects.push(`<rect x="${c + pad}" y="${r + pad}" width="1" height="1"/>`);
      }
    }
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${vb} ${vb}" shape-rendering="crispEdges"><rect width="${vb}" height="${vb}" fill="#ffffff"/><g fill="#111827">${rects.join("")}</g></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
