// Saran awal PRD; pengguna tetap dapat mengubah radius.
export function radiusAwal(hari: number) {
  return hari <= 2 ? 3 : hari <= 14 ? 5 : hari <= 60 ? 10 : 15;
}
export function radiusValid(nilai: string | undefined, awal: number) {
  const n = Number(nilai);
  return Number.isInteger(n) && n >= 1 && n <= 100 ? n : awal;
}
