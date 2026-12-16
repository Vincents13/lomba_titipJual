// PostgREST mengembalikan kolom geography sebagai heksadesimal EWKB, misalnya
// "0101000020E6100000" + 8 byte bujur + 8 byte lintang. Dipakai untuk menampilkan pin tersimpan.
export function titikDariEwkb(hex: unknown): { lat: number; lng: number } | null {
  if (typeof hex !== "string" || !/^[0-9a-fA-F]+$/.test(hex) || hex.length < 42) return null;
  const byte = new Uint8Array(hex.length / 2);
  for (let i = 0; i < byte.length; i++) byte[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  const v = new DataView(byte.buffer);
  const kecil = byte[0] === 1;
  const jenis = v.getUint32(1, kecil);
  if ((jenis & 0xff) !== 1) return null; // hanya Point
  const awal = jenis & 0x20000000 ? 9 : 5; // lewati SRID bila ada
  if (byte.length < awal + 16) return null;
  const lng = v.getFloat64(awal, kecil);
  const lat = v.getFloat64(awal + 8, kecil);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return { lat, lng };
}
