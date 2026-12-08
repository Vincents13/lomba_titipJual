export function teksReputasi(persen: number | null | undefined, peran: "umkm" | "toko") {
  return persen == null ? "Belum ada rating" : `${peran === "umkm" ? "Tingkat laku" : "Setor tepat waktu"} ${persen}%`;
}
