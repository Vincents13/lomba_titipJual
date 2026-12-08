// Pengubah isian teks menjadi angka dan sebaliknya. Dipakai form di browser dan Server Action.

// "Rp12.000", "12 000", atau "12000" menjadi 12000. Isian kosong menjadi undefined.
export function angkaDariTeks(nilai: unknown): number | undefined {
  if (typeof nilai === "number") return Number.isFinite(nilai) ? nilai : undefined;
  if (typeof nilai !== "string") return undefined;
  const digit = nilai.replace(/[^0-9]/g, "");
  if (digit === "") return undefined;
  return Number(digit);
}

// Lintang/bujur dari input tersembunyi. Isian kosong menjadi undefined.
export function koordinatDariTeks(nilai: unknown): number | undefined {
  if (typeof nilai !== "string" || nilai.trim() === "") return undefined;
  const angka = Number(nilai);
  return Number.isFinite(angka) ? angka : undefined;
}

const formatRupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

// 192000 menjadi "Rp192.000" (tanpa spasi, seperti di prototipe).
export function rupiah(nilai: number): string {
  return formatRupiah.format(nilai).replace(/\s/g, "");
}

// "0812-3456-7890", "+62 812 3456 7890", atau "812345678" menjadi "6281234567890".
// Nomor disimpan tanpa awalan + agar langsung bisa dipakai di tautan wa.me.
export function normalisasiNoWa(nilai: unknown): string {
  if (typeof nilai !== "string") return "";
  let digit = nilai.replace(/[^0-9]/g, "");
  if (digit.startsWith("0")) digit = `62${digit.slice(1)}`;
  else if (digit.startsWith("8")) digit = `62${digit}`;
  return digit;
}

// Dipasang di onInput kolom harga: "12000" langsung tampil "12.000" saat diketik.
// Server tetap membaca angkanya lewat angkaDariTeks, jadi titik tidak mengganggu.
export function rapikanRibuanSaatKetik(e: { currentTarget: HTMLInputElement }) {
  const elemen = e.currentTarget;
  const digit = elemen.value.replace(/[^0-9]/g, "").replace(/^0+(?=\d)/, "");
  elemen.value = digit === "" ? "" : new Intl.NumberFormat("id-ID").format(Number(digit));
}
