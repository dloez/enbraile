import { createInflate } from "node:zlib";
import { PNG } from "pngjs";

export type Rgba = { width: number; height: number; data: Uint8Array };

const SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];
const CHANNELS: Record<number, number> = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 };

type Header = { width: number; height: number; depth: number; color: number; interlace: number };

function chunksOf(bytes: Uint8Array): { header: Header; palette: Uint8Array | null; transparency: Uint8Array | null; data: Uint8Array[] } | null {
  if (bytes.length < 33 || SIGNATURE.some((byte, at) => bytes[at] !== byte)) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let header: Header | null = null;
  let palette: Uint8Array | null = null;
  let transparency: Uint8Array | null = null;
  const data: Uint8Array[] = [];
  for (let at = 8; at + 8 <= bytes.length; ) {
    const length = view.getUint32(at);
    const type = String.fromCharCode(bytes[at + 4]!, bytes[at + 5]!, bytes[at + 6]!, bytes[at + 7]!);
    const body = bytes.subarray(at + 8, at + 8 + length);
    if (type === "IHDR") header = { width: view.getUint32(at + 8), height: view.getUint32(at + 12), depth: body[8]!, color: body[9]!, interlace: body[12]! };
    else if (type === "PLTE") palette = body;
    else if (type === "tRNS") transparency = body;
    else if (type === "IDAT") data.push(body);
    else if (type === "IEND") break;
    at += 12 + length;
  }
  return header ? { header, palette, transparency, data } : null;
}

function paeth(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
}

function unfilter(kind: number, row: Uint8Array, prev: Uint8Array, step: number) {
  const length = row.length;
  if (kind === 1) for (let i = step; i < length; i += 1) row[i] = (row[i]! + row[i - step]!) & 255;
  else if (kind === 2) for (let i = 0; i < length; i += 1) row[i] = (row[i]! + prev[i]!) & 255;
  else if (kind === 3) for (let i = 0; i < length; i += 1) row[i] = (row[i]! + (((i >= step ? row[i - step]! : 0) + prev[i]!) >> 1)) & 255;
  else if (kind === 4) for (let i = 0; i < length; i += 1) row[i] = (row[i]! + paeth(i >= step ? row[i - step]! : 0, prev[i]!, i >= step ? prev[i - step]! : 0)) & 255;
}

function whole(bytes: Uint8Array, factor: number): Rgba | null {
  try {
    const png = PNG.sync.read(Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength));
    return shrink({ width: png.width, height: png.height, data: new Uint8Array(png.data.buffer, png.data.byteOffset, png.data.byteLength) }, factor);
  } catch {
    return null;
  }
}

export function shrink(image: Rgba, factor: number): Rgba {
  if (factor === 1) return image;
  const width = Math.floor(image.width / factor);
  const height = Math.floor(image.height / factor);
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const from = ((y * factor) * image.width + x * factor) * 4;
      data.set(image.data.subarray(from, from + 4), (y * width + x) * 4);
    }
  }
  return { width, height, data };
}

export async function decodeShrunk(bytes: Uint8Array | undefined, factor: number): Promise<Rgba | null> {
  if (!bytes) return null;
  const read = chunksOf(bytes);
  if (!read) return null;
  const { header, palette, transparency } = read;
  const channels = CHANNELS[header.color];
  const plain = header.depth === 8 || (header.color === 3 && [1, 2, 4].includes(header.depth));
  if (!channels || !plain || header.interlace !== 0 || (header.color === 3 && !palette)) return whole(bytes, factor);
  const bits = header.depth * channels;
  const stride = Math.ceil((header.width * bits) / 8);
  const step = Math.max(1, bits >> 3);
  const width = Math.floor(header.width / factor);
  const height = Math.floor(header.height / factor);
  const out = new Uint8Array(width * height * 4);
  let prev = new Uint8Array(stride);
  let row = new Uint8Array(stride);
  let filled = -1;
  let kind = 0;
  let y = 0;
  const key = header.color === 0 && transparency && transparency.length >= 2 ? (transparency[0]! << 8) | transparency[1]! : -1;
  const rgbKey =
    header.color === 2 && transparency && transparency.length >= 6 ? [(transparency[0]! << 8) | transparency[1]!, (transparency[2]! << 8) | transparency[3]!, (transparency[4]! << 8) | transparency[5]!] : null;
  const emit = () => {
    unfilter(kind, row, prev, step);
    if (y % factor === 0 && y / factor < height) {
      const base = (y / factor) * width * 4;
      for (let x = 0; x < width; x += 1) {
        const sx = x * factor;
        const d = base + x * 4;
        if (header.color === 6) {
          out[d] = row[sx * 4]!;
          out[d + 1] = row[sx * 4 + 1]!;
          out[d + 2] = row[sx * 4 + 2]!;
          out[d + 3] = row[sx * 4 + 3]!;
        } else if (header.color === 2) {
          const r = row[sx * 3]!;
          const g = row[sx * 3 + 1]!;
          const b = row[sx * 3 + 2]!;
          out[d] = r;
          out[d + 1] = g;
          out[d + 2] = b;
          out[d + 3] = rgbKey && rgbKey[0] === r && rgbKey[1] === g && rgbKey[2] === b ? 0 : 255;
        } else if (header.color === 3) {
          const index = header.depth === 8 ? row[sx]! : (row[(sx * header.depth) >> 3]! >> (8 - header.depth - ((sx * header.depth) & 7))) & ((1 << header.depth) - 1);
          out[d] = palette![index * 3] ?? 0;
          out[d + 1] = palette![index * 3 + 1] ?? 0;
          out[d + 2] = palette![index * 3 + 2] ?? 0;
          out[d + 3] = transparency && index < transparency.length ? transparency[index]! : 255;
        } else {
          const gray = row[sx * channels]!;
          out[d] = gray;
          out[d + 1] = gray;
          out[d + 2] = gray;
          out[d + 3] = header.color === 4 ? row[sx * 2 + 1]! : gray === key ? 0 : 255;
        }
      }
    }
    [prev, row] = [row, prev];
    y += 1;
  };
  const take = (chunk: Uint8Array) => {
    for (let at = 0; at < chunk.length && y < header.height; ) {
      if (filled === -1) {
        kind = chunk[at]!;
        filled = 0;
        at += 1;
        continue;
      }
      const count = Math.min(stride - filled, chunk.length - at);
      row.set(chunk.subarray(at, at + count), filled);
      filled += count;
      at += count;
      if (filled === stride) {
        emit();
        filled = -1;
      }
    }
  };
  try {
    await new Promise<void>((resolve, reject) => {
      const inflate = createInflate();
      inflate.on("data", (chunk: Buffer) => take(chunk));
      inflate.on("end", resolve);
      inflate.on("error", reject);
      for (const part of read.data) inflate.write(part);
      inflate.end();
    });
  } catch {
    return whole(bytes, factor);
  }
  return y >= header.height ? { width, height, data: out } : whole(bytes, factor);
}
