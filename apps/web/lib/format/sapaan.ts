// Nama untuk sapaan "Halo, …". Biasanya kata pertama nama, tetapi bila kata pertama adalah
// panggilan (Bu, Pak, Mas, …) kata berikutnya ikut, supaya "Bu Sri" tidak menjadi "Bu".
const PANGGILAN = new Set(["bu", "ibu", "pak", "bapak", "mas", "mbak", "mba", "kak", "bang", "abang", "cik", "ci", "ko", "koh", "teh", "aa", "dik", "om", "tante"]);

export function namaSapaan(nama: string): string {
  const kata = nama.trim().split(/\s+/).filter(Boolean);
  if (kata.length === 0) return "";
  const pertama = kata[0]!.replace(/\.$/, "").toLowerCase();
  return PANGGILAN.has(pertama) && kata.length > 1 ? `${kata[0]} ${kata[1]}` : kata[0]!;
}
