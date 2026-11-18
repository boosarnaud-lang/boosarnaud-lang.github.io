const HEADER = 6;
const ENTRY = 16;

const pngSize = (png) => png.readUInt32BE(16);

// ICONDIR, one ICONDIRENTRY per image, then the PNG payloads in order.
export function packIco(pngs) {
  const header = Buffer.alloc(HEADER + ENTRY * pngs.length);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(pngs.length, 4);
  let offset = header.length;
  pngs.forEach((png, i) => {
    const at = HEADER + ENTRY * i;
    // The entry stores dimensions in one byte; 0 means 256.
    const size = pngSize(png) >= 256 ? 0 : pngSize(png);
    header.writeUInt8(size, at);
    header.writeUInt8(size, at + 1);
    header.writeUInt16LE(1, at + 4);
    header.writeUInt16LE(32, at + 6);
    header.writeUInt32LE(png.length, at + 8);
    header.writeUInt32LE(offset, at + 12);
    offset += png.length;
  });
  return Buffer.concat([header, ...pngs]);
}
