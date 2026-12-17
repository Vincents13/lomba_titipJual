// Tahap bayar nota, sama dengan privat.tahap_bayar di database. Satu tagihan hanya berisi kunjungan
// pada kemitraan dan jatuh tempo yang sama DAN tahap bayar yang sama, supaya kunjungan baru di hari
// yang sama tidak tergabung dengan kunjungan yang sudah lunas atau sudah ditandai bayar.
//   1 = belum dibayar atau bermasalah, 2 = dibayar menurut toko, 3 = lunas.
export function tahapBayar(status: string): 1 | 2 | 3 | null {
  if (status === "belum_dibayar" || status === "bermasalah") return 1;
  if (status === "dibayar_menurut_toko") return 2;
  if (status === "lunas") return 3;
  return null;
}

type NotaKunci = {
  id: string;
  kemitraan_id: string;
  jatuh_tempo: string | null;
  status: string;
  pembayaran?: { ditandai_pada: string }[] | null;
};

// Kunci kelompok tagihan; null bila nota belum masuk tagihan. Sama dengan privat.nota_satu_tagihan:
// yang belum dibayar digabung per jatuh tempo, sedangkan yang sudah ditandai bayar atau lunas
// dipisah per pembayaran. Nota yang dibayar dengan satu tombol punya waktu tanda bayar yang sama.
export function kunciTagihan(n: NotaKunci): string | null {
  const t = tahapBayar(n.status);
  if (!n.jatuh_tempo || !t) return null;
  const dasar = `${n.kemitraan_id}|${n.jatuh_tempo}|${t}`;
  if (t === 1) return dasar;
  const waktu = (n.pembayaran ?? []).map((b) => new Date(b.ditandai_pada).getTime()).filter(Number.isFinite);
  return `${dasar}|${waktu.length ? Math.max(...waktu) : n.id}`;
}
