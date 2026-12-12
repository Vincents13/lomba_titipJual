// Nomor WhatsApp untuk tautan wa.me: hanya angka, 0 di depan diganti 62.
// "0812-3456-7890" → "6281234567890"; "+62 812 3456 7890" → "6281234567890".
export function normalkanNoWa(nomor: string | null | undefined): string | null {
  const angka = (nomor ?? "").replace(/\D/g, "");
  if (angka === "") return null;
  return angka.startsWith("0") ? `62${angka.slice(1)}` : angka;
}

// Tautan wa.me dengan pesan terisi. Tanpa nomor, WhatsApp meminta pengguna memilih kontak.
export function tautanWa(nomor: string | null, pesan: string): string {
  const teks = encodeURIComponent(pesan);
  return nomor ? `https://wa.me/${nomor}?text=${teks}` : `https://wa.me/?text=${teks}`;
}
