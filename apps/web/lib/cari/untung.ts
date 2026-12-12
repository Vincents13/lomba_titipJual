// Perkiraan untung UMKM per barang laku di toko tertentu, untuk membandingkan toko saat mencari.
// Bila toko mengisi komisi acuan, harga setor diperkirakan dari komisi itu:
//   harga setor = harga jual × (100% − komisi), dibulatkan ke rupiah terdekat
//   untung      = harga setor − modal
// Contoh PRD: harga jual Rp12.000, modal Rp6.500. Toko berkomisi 20% → setor Rp9.600, untung Rp3.100.
// Toko berkomisi 15% → setor Rp10.200, untung Rp3.700.
// Bila komisi toko belum diisi, dipakai harga setor standar produk. Angka final tetap mengikuti kontrak.
export function perkiraanUntung(
  produk: { harga_jual: number; harga_setor_standar: number; modal: number | null },
  komisiPersen: number | null,
): { untung: number; dariKomisiToko: boolean } | null {
  if (produk.modal == null) return null;
  if (komisiPersen == null) return { untung: produk.harga_setor_standar - produk.modal, dariKomisiToko: false };
  const setor = Math.round((produk.harga_jual * (100 - komisiPersen)) / 100);
  return { untung: setor - produk.modal, dariKomisiToko: true };
}
