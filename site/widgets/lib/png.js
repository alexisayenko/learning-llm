const crcTable = Array.from({ length: 256 }, (_, index) => {
  let value = index;
  for (let bit = 0; bit < 8; bit++) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  return value >>> 0;
});

function crc(bytes) {
  let value = 0xffffffff;
  for (const byte of bytes) value = crcTable[(value ^ byte) & 255] ^ (value >>> 8);
  return (value ^ 0xffffffff) >>> 0;
}

function adler(bytes) {
  let a = 1;
  let b = 0;
  for (const byte of bytes) {
    a = (a + byte) % 65521;
    b = (b + a) % 65521;
  }
  return ((b << 16) | a) >>> 0;
}

const four = (value) => [value >>> 24, (value >>> 16) & 255, (value >>> 8) & 255, value & 255];

function chunk(type, data) {
  const body = [...type].map((letter) => letter.charCodeAt(0)).concat(data);
  return [...four(data.length), ...body, ...four(crc(body))];
}

// A PNG whose pixel data is stored, not compressed: zlib allows blocks of raw bytes, so no deflate is needed.
export function greyPng(width, height, shades) {
  const raw = [];
  for (let row = 0; row < height; row++) {
    raw.push(0);
    for (let column = 0; column < width; column++) raw.push(shades[row * width + column]);
  }
  const stored = [0x78, 0x01];
  for (let at = 0; at < raw.length; at += 32768) {
    const block = raw.slice(at, at + 32768);
    const size = block.length;
    stored.push(at + size >= raw.length ? 1 : 0, size & 255, size >>> 8, ~size & 255, (~size >>> 8) & 255, ...block);
  }
  stored.push(...four(adler(raw)));
  const bytes = [137, 80, 78, 71, 13, 10, 26, 10, ...chunk('IHDR', [...four(width), ...four(height), 8, 0, 0, 0, 0]), ...chunk('IDAT', stored), ...chunk('IEND', [])];
  let text = '';
  for (let at = 0; at < bytes.length; at += 8192) text += String.fromCharCode(...bytes.slice(at, at + 8192));
  return `data:image/png;base64,${btoa(text)}`;
}
