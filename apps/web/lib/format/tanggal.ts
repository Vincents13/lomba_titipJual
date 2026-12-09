// Format tanggal untuk tampilan, selalu dalam zona waktu Indonesia bagian barat.

const TANGGAL_PENDEK = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Jakarta",
});

const TANGGAL_JAM = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Jakarta",
});

// "2026-12-08T03:00:00Z" menjadi "8 Des 2026".
export function tanggalPendek(iso: string | Date): string {
  return TANGGAL_PENDEK.format(typeof iso === "string" ? new Date(iso) : iso);
}

// "2026-12-08T03:00:00Z" menjadi "8 Des, 10.00".
export function tanggalJam(iso: string | Date): string {
  return TANGGAL_JAM.format(typeof iso === "string" ? new Date(iso) : iso);
}
