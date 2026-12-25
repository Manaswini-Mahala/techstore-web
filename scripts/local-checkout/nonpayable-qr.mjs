import { deflateSync } from 'node:zlib';

// Fixed Version 2-L byte-mode QR, mask 0. Only the inert demonstration label
// is encoded; no payment URI, beneficiary, amount, account or credential exists.
export const qrLabel = 'EDS-UPI-DEMO-NOT-PAYABLE';
export function createNonpayableQr() {
  const bits = [];
  const append = (value, length) => {
    for (let bit = length - 1; bit >= 0; bit -= 1) bits.push((value >>> bit) & 1);
  };
  const label = Buffer.from(qrLabel, 'ascii');
  append(4, 4);
  append(label.length, 8);
  for (const byte of label) append(byte, 8);
  append(0, 4);
  while (bits.length % 8) bits.push(0);
  const data = [];
  for (let index = 0; index < bits.length; index += 8) {
    data.push(bits.slice(index, index + 8).reduce((value, bit) => (value << 1) | bit, 0));
  }
  while (data.length < 34) data.push(data.length % 2 === 0 ? 0xec : 0x11);
  const multiply = (a, b) => {
    let result = 0;
    for (let index = 7; index >= 0; index -= 1) {
      result = (result << 1) ^ ((result >>> 7) * 0x11d);
      result ^= ((b >>> index) & 1) * a;
    }
    return result;
  };
  const divisor = Array(10).fill(0);
  divisor[9] = 1;
  let root = 1;
  for (let degree = 0; degree < 10; degree += 1) {
    for (let index = 0; index < 10; index += 1) {
      divisor[index] = multiply(divisor[index], root) ^ (index < 9 ? divisor[index + 1] : 0);
    }
    root = multiply(root, 2);
  }
  const parity = Array(10).fill(0);
  for (const byte of data) {
    const factor = byte ^ parity.shift();
    parity.push(0);
    for (let index = 0; index < 10; index += 1) parity[index] ^= multiply(divisor[index], factor);
  }
  const size = 25;
  const modules = Array.from({ length: size }, () => Array(size).fill(null));
  const set = (x, y, value) => { modules[y][x] = value ? 1 : 0; };
  for (const [left, top] of [[0, 0], [18, 0], [0, 18]]) {
    for (let y = -1; y <= 7; y += 1) for (let x = -1; x <= 7; x += 1) {
      if (left + x < 0 || top + y < 0 || left + x >= size || top + y >= size) continue;
      set(left + x, top + y, x >= 0 && x <= 6 && y >= 0 && y <= 6
        && (x === 0 || x === 6 || y === 0 || y === 6 || (x >= 2 && x <= 4 && y >= 2 && y <= 4)));
    }
  }
  for (let offset = 8; offset < size - 8; offset += 1) {
    set(offset, 6, offset % 2 === 0);
    set(6, offset, offset % 2 === 0);
  }
  for (let y = -2; y <= 2; y += 1) for (let x = -2; x <= 2; x += 1) {
    set(18 + x, 18 + y, Math.max(Math.abs(x), Math.abs(y)) !== 1);
  }
  const formatData = 8;
  let remainder = formatData;
  for (let index = 0; index < 10; index += 1) remainder = (remainder << 1) ^ ((remainder >>> 9) * 0x537);
  const format = ((formatData << 10) | remainder) ^ 0x5412;
  const formatBit = (index) => (format >>> index) & 1;
  for (let index = 0; index <= 5; index += 1) set(8, index, formatBit(index));
  set(8, 7, formatBit(6)); set(8, 8, formatBit(7)); set(7, 8, formatBit(8));
  for (let index = 9; index < 15; index += 1) set(14 - index, 8, formatBit(index));
  for (let index = 0; index < 8; index += 1) set(size - 1 - index, 8, formatBit(index));
  for (let index = 8; index < 15; index += 1) set(8, size - 15 + index, formatBit(index));
  set(8, size - 8, 1);
  const encoded = [...data, ...parity];
  let position = 0;
  let upward = true;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vertical = 0; vertical < size; vertical += 1) {
      const y = upward ? size - 1 - vertical : vertical;
      for (let offset = 0; offset < 2; offset += 1) {
        const x = right - offset;
        if (modules[y][x] !== null) continue;
        const bit = position < encoded.length * 8 ? (encoded[position >>> 3] >>> (7 - (position & 7))) & 1 : 0;
        set(x, y, bit ^ Number((x + y) % 2 === 0));
        position += 1;
      }
    }
    upward = !upward;
  }
  const scale = 6;
  const width = (size + 8) * scale;
  const pixels = Buffer.alloc((width + 1) * width, 255);
  for (let y = 0; y < width; y += 1) {
    pixels[y * (width + 1)] = 0;
    for (let x = 0; x < width; x += 1) {
      const mx = Math.floor(x / scale) - 4;
      const my = Math.floor(y / scale) - 4;
      if (mx >= 0 && my >= 0 && mx < size && my < size && modules[my][mx]) pixels[y * (width + 1) + x + 1] = 0;
    }
  }
  const chunk = (type, value) => {
    const body = Buffer.concat([Buffer.from(type), value]);
    let crc = 0xffffffff;
    for (const byte of body) {
      crc ^= byte;
      for (let index = 0; index < 8; index += 1) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
    }
    const result = Buffer.alloc(body.length + 8);
    result.writeUInt32BE(value.length);
    body.copy(result, 4);
    result.writeUInt32BE((crc ^ 0xffffffff) >>> 0, body.length + 4);
    return result;
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width); header.writeUInt32BE(width, 4); header[8] = 8;
  return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', header),
    chunk('tEXt', Buffer.from(`Description\0${qrLabel}`)), chunk('IDAT', deflateSync(pixels)), chunk('IEND', Buffer.alloc(0))]);
}
