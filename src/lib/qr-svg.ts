/**
 * Gerador local de QR Code (ISO/IEC 18004, modo Byte, correção de erro L, versões 1–10).
 * Zero dependências externas, zero rede — retorna matriz booleana e path SVG otimizado.
 */

// Capacidade em bytes (modo Byte, ECC L) e parâmetros de bloco por versão (1..10)
interface VersionSpec {
  version: number;
  size: number;
  dataCodewords: number;
  ecPerBlock: number;
  blocks: Array<{ count: number; data: number }>;
  align: number[];
}

const VERSIONS: readonly VersionSpec[] = [
  { version: 1, size: 21, dataCodewords: 19, ecPerBlock: 7, blocks: [{ count: 1, data: 19 }], align: [] },
  { version: 2, size: 25, dataCodewords: 34, ecPerBlock: 10, blocks: [{ count: 1, data: 34 }], align: [6, 18] },
  { version: 3, size: 29, dataCodewords: 55, ecPerBlock: 15, blocks: [{ count: 1, data: 55 }], align: [6, 22] },
  { version: 4, size: 33, dataCodewords: 80, ecPerBlock: 20, blocks: [{ count: 1, data: 80 }], align: [6, 26] },
  { version: 5, size: 37, dataCodewords: 108, ecPerBlock: 26, blocks: [{ count: 1, data: 108 }], align: [6, 30] },
  { version: 6, size: 41, dataCodewords: 136, ecPerBlock: 18, blocks: [{ count: 2, data: 68 }], align: [6, 34] },
  { version: 7, size: 45, dataCodewords: 156, ecPerBlock: 20, blocks: [{ count: 2, data: 78 }], align: [6, 22, 38] },
  { version: 8, size: 49, dataCodewords: 194, ecPerBlock: 24, blocks: [{ count: 2, data: 97 }], align: [6, 24, 42] },
  { version: 9, size: 53, dataCodewords: 232, ecPerBlock: 30, blocks: [{ count: 2, data: 116 }], align: [6, 26, 46] },
  {
    version: 10,
    size: 57,
    dataCodewords: 274,
    ecPerBlock: 18,
    blocks: [
      { count: 2, data: 68 },
      { count: 2, data: 69 },
    ],
    align: [6, 28, 50],
  },
];

// Tabelas GF(256) com polinômio primitivo 0x11d
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(degree: number): Uint8Array {
  let poly = new Uint8Array([1]);
  for (let i = 0; i < degree; i++) {
    const next = new Uint8Array(poly.length + 1);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsComputeEc(data: Uint8Array, ecCount: number): Uint8Array {
  const gen = rsGeneratorPoly(ecCount);
  const rem = new Uint8Array(ecCount);
  for (let i = 0; i < data.length; i++) {
    const factor = data[i] ^ rem[0];
    rem.copyWithin(0, 1);
    rem[ecCount - 1] = 0;
    if (factor !== 0) {
      for (let j = 0; j < ecCount; j++) {
        rem[j] ^= gfMul(gen[j + 1], factor);
      }
    }
  }
  return rem;
}

function pickVersion(byteLength: number): VersionSpec {
  for (const spec of VERSIONS) {
    const charCountBits = spec.version >= 10 ? 16 : 8;
    const totalBits = 4 + charCountBits + byteLength * 8;
    if (Math.ceil(totalBits / 8) <= spec.dataCodewords) return spec;
  }
  throw new Error('Texto excede a capacidade máxima do QR Code local (versão 10).');
}

function encodeDataCodewords(bytes: Uint8Array, spec: VersionSpec): Uint8Array {
  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
  };

  // Modo Byte = 0100
  pushBits(0b0100, 4);
  pushBits(bytes.length, spec.version >= 10 ? 16 : 8);
  for (const b of bytes) pushBits(b, 8);

  const capacityBits = spec.dataCodewords * 8;
  // Terminador (até 4 zeros)
  for (let i = 0; i < 4 && bits.length < capacityBits; i++) bits.push(0);
  // Alinha em múltiplo de 8
  while (bits.length % 8 !== 0) bits.push(0);

  const out = new Uint8Array(spec.dataCodewords);
  let byteIdx = 0;
  for (let i = 0; i < bits.length; i += 8) {
    let val = 0;
    for (let j = 0; j < 8; j++) val = (val << 1) | bits[i + j];
    out[byteIdx++] = val;
  }
  // Padding alternado 0xEC / 0x11
  const pads = [0xec, 0x11];
  let p = 0;
  while (byteIdx < spec.dataCodewords) {
    out[byteIdx++] = pads[p++ & 1];
  }
  return out;
}

function interleaveCodewords(data: Uint8Array, spec: VersionSpec): Uint8Array {
  const dataBlocks: Uint8Array[] = [];
  const ecBlocks: Uint8Array[] = [];
  let offset = 0;
  for (const group of spec.blocks) {
    for (let i = 0; i < group.count; i++) {
      const slice = data.subarray(offset, offset + group.data);
      offset += group.data;
      dataBlocks.push(slice);
      ecBlocks.push(rsComputeEc(slice, spec.ecPerBlock));
    }
  }
  const maxData = Math.max(...dataBlocks.map((b) => b.length));
  const totalLen = data.length + ecBlocks.length * spec.ecPerBlock;
  const result = new Uint8Array(totalLen);
  let idx = 0;
  for (let i = 0; i < maxData; i++) {
    for (const block of dataBlocks) {
      if (i < block.length) result[idx++] = block[i];
    }
  }
  for (let i = 0; i < spec.ecPerBlock; i++) {
    for (const block of ecBlocks) {
      result[idx++] = block[i];
    }
  }
  return result;
}

function formatBits(mask: number): number {
  // ECC L = 01
  const data = (0b01 << 3) | (mask & 7);
  let rem = data << 10;
  for (let i = 4; i >= 0; i--) {
    if (rem & (1 << (i + 10))) rem ^= 0x537 << i;
  }
  return ((data << 10) | rem) ^ 0x5412;
}

function versionBits(version: number): number {
  let rem = version << 12;
  for (let i = 5; i >= 0; i--) {
    if (rem & (1 << (i + 12))) rem ^= 0x1f25 << i;
  }
  return (version << 12) | rem;
}

function maskCondition(mask: number, r: number, c: number): boolean {
  switch (mask) {
    case 0:
      return (r + c) % 2 === 0;
    case 1:
      return r % 2 === 0;
    case 2:
      return c % 3 === 0;
    case 3:
      return (r + c) % 3 === 0;
    case 4:
      return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    case 5:
      return ((r * c) % 2) + ((r * c) % 3) === 0;
    case 6:
      return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    case 7:
      return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
    default:
      return false;
  }
}

function penaltyScore(grid: Uint8Array, size: number): number {
  let score = 0;
  // Regra 1: corridas horizontais e verticais >= 5
  for (let r = 0; r < size; r++) {
    let runH = 1;
    let runV = 1;
    for (let c = 1; c < size; c++) {
      if (grid[r * size + c] === grid[r * size + c - 1]) runH++;
      else {
        if (runH >= 5) score += 3 + (runH - 5);
        runH = 1;
      }
      if (grid[c * size + r] === grid[(c - 1) * size + r]) runV++;
      else {
        if (runV >= 5) score += 3 + (runV - 5);
        runV = 1;
      }
    }
    if (runH >= 5) score += 3 + (runH - 5);
    if (runV >= 5) score += 3 + (runV - 5);
  }
  // Regra 2: blocos 2x2
  for (let r = 0; r < size - 1; r++) {
    for (let c = 0; c < size - 1; c++) {
      const v = grid[r * size + c];
      if (
        v === grid[r * size + c + 1] &&
        v === grid[(r + 1) * size + c] &&
        v === grid[(r + 1) * size + c + 1]
      ) {
        score += 3;
      }
    }
  }
  // Regra 4: proporção de módulos escuros
  let dark = 0;
  for (let i = 0; i < grid.length; i++) dark += grid[i];
  const pct = (dark * 100) / grid.length;
  score += Math.floor(Math.abs(pct - 50) / 5) * 10;
  return score;
}

export interface QrMatrix {
  size: number;
  version: number;
  modules: boolean[];
}

export function encodeQrMatrix(text: string): QrMatrix {
  const bytes = new TextEncoder().encode(text);
  const spec = pickVersion(bytes.length);
  const size = spec.size;
  const codewords = interleaveCodewords(encodeDataCodewords(bytes, spec), spec);

  const isFunc = new Uint8Array(size * size);
  const base = new Uint8Array(size * size);

  const setFunc = (r: number, c: number, dark: boolean) => {
    if (r < 0 || r >= size || c < 0 || c >= size) return;
    isFunc[r * size + c] = 1;
    base[r * size + c] = dark ? 1 : 0;
  };

  // Padrões localizadores (3 cantos) + separadores
  const drawFinder = (top: number, left: number) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = top + dr;
        const c = left + dc;
        if (r < 0 || r >= size || c < 0 || c >= size) continue;
        const dist = Math.max(Math.abs(dr - 3), Math.abs(dc - 3));
        const dark = dist !== 2 && dist !== 4;
        setFunc(r, c, dark);
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  // Padrões de alinhamento
  for (const r of spec.align) {
    for (const c of spec.align) {
      if (isFunc[r * size + c]) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dist = Math.max(Math.abs(dr), Math.abs(dc));
          setFunc(r + dr, c + dc, dist !== 1);
        }
      }
    }
  }

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    setFunc(6, i, i % 2 === 0);
    setFunc(i, 6, i % 2 === 0);
  }

  // Reserva áreas de formato e módulo escuro fixo
  for (let i = 0; i <= 8; i++) {
    if (!isFunc[8 * size + i]) setFunc(8, i, false);
    if (!isFunc[i * size + 8]) setFunc(i, 8, false);
  }
  for (let i = 0; i < 8; i++) {
    setFunc(8, size - 1 - i, false);
    setFunc(size - 1 - i, 8, false);
  }
  setFunc(size - 8, 8, true);

  // Informação de versão (>= 7)
  if (spec.version >= 7) {
    const vBits = versionBits(spec.version);
    for (let i = 0; i < 18; i++) {
      const bit = ((vBits >>> i) & 1) === 1;
      const a = size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      setFunc(a, b, bit);
      setFunc(b, a, bit);
    }
  }

  // Preenche dados em zigue-zague da direita para a esquerda
  let bitIdx = 0;
  const totalDataBits = codewords.length * 8;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    const upward = ((right + 1) & 2) === 0;
    for (let step = 0; step < size; step++) {
      const r = upward ? size - 1 - step : step;
      for (let dx = 0; dx < 2; dx++) {
        const c = right - dx;
        if (isFunc[r * size + c]) continue;
        let bit = 0;
        if (bitIdx < totalDataBits) {
          bit = (codewords[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1;
          bitIdx++;
        }
        base[r * size + c] = bit;
      }
    }
  }

  // Escolhe a máscara com menor penalidade
  let bestGrid = base;
  let bestScore = Number.POSITIVE_INFINITY;
  for (let mask = 0; mask < 8; mask++) {
    const candidate = base.slice();
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const idx = r * size + c;
        if (!isFunc[idx] && maskCondition(mask, r, c)) {
          candidate[idx] ^= 1;
        }
      }
    }
    const fBits = formatBits(mask);
    for (let i = 0; i <= 5; i++) candidate[8 * size + i] = (fBits >>> i) & 1;
    candidate[8 * size + 7] = (fBits >>> 6) & 1;
    candidate[8 * size + 8] = (fBits >>> 7) & 1;
    candidate[7 * size + 8] = (fBits >>> 8) & 1;
    for (let i = 9; i < 15; i++) candidate[(14 - i) * size + 8] = (fBits >>> i) & 1;
    for (let i = 0; i < 8; i++) candidate[8 * size + (size - 1 - i)] = (fBits >>> (14 - i)) & 1;
    for (let i = 8; i < 15; i++) candidate[(size - 15 + i) * size + 8] = (fBits >>> (14 - i)) & 1;
    candidate[(size - 8) * size + 8] = 1;

    const score = penaltyScore(candidate, size);
    if (score < bestScore) {
      bestScore = score;
      bestGrid = candidate;
    }
  }

  return {
    size,
    version: spec.version,
    modules: Array.from(bestGrid, (v) => v === 1),
  };
}

/** Constrói um único path SVG contendo todos os módulos escuros (com margem quiet-zone). */
export function buildQrSvgPath(matrix: QrMatrix, quietZone = 2): { viewBoxSize: number; path: string } {
  const { size, modules } = matrix;
  const parts: string[] = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (modules[r * size + c]) {
        parts.push(`M${c + quietZone} ${r + quietZone}h1v1h-1z`);
      }
    }
  }
  return {
    viewBoxSize: size + quietZone * 2,
    path: parts.join(''),
  };
}
