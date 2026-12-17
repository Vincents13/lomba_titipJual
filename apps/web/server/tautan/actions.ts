"use server";

// Server Action halaman tautan nota /n/[token] (aksi tanpa login, hanya toko mandiri) dan
// klaim profil /n/[token]/klaim (akun toko yang masuk). Hanya memvalidasi bentuk isian; token,
// status, versi, jenis toko, dan hak klaim dijaga fungsi database. Token tidak ditulis ke log.

import { redirect } from "next/navigation";
import type { Enums } from "@/lib/supabase/database.types";
import type { StatusAksiNota, StatusBayar } from "@/server/nota/actions";
import { adalahToken, lihatTautan } from "@/server/tautan/queries";
import { konfirmasiLewatTautanRpc, sanggahLewatTautanRpc, tandaiBayarLewatTautanRpc } from "@/server/tautan/rpc";
import { buatKlienServer } from "@/server/supabase/server";

const PESAN_TAUTAN = "Tautan tidak berlaku. Minta tautan baru ke UMKM.";

function bilanganBulat(nilai: unknown): number | undefined {
  if (typeof nilai !== "string" || !/^\d{1,9}$/.test(nilai.trim())) return undefined;
  return Number(nilai.trim());
}

function adalahMetode(nilai: unknown): nilai is Enums<"metode_bayar"> {
  return nilai === "tunai" || nilai === "transfer";
}

function bacaTokenVersi(formData: FormData): { token: string; versi: number } | { pesan: string } {
  const token = formData.get("token");
  if (!adalahToken(token)) return { pesan: PESAN_TAUTAN };
  const versi = bilanganBulat(formData.get("versi"));
  if (versi === undefined || versi < 1) return { pesan: "Versi nota tidak valid. Muat ulang halaman." };
  return { token, versi };
}

export async function konfirmasiLewatTautan(_sebelumnya: StatusAksiNota, formData: FormData): Promise<StatusAksiNota> {
  const isian = bacaTokenVersi(formData);
  if ("pesan" in isian) return isian;
  const hasil = await konfirmasiLewatTautanRpc(isian.token, isian.versi);
  if (!hasil.ok) return { pesan: hasil.pesan };
  redirect(`/n/${isian.token}?berhasil=konfirmasi`);
}

// Alasan dirangkai di server dari baris lihat_tautan_nota (bukan dari browser), sama dengan
// sanggahNota toko berakun. "produk" berisi nama produk karena tautan tidak memuat id produk.
export async function sanggahLewatTautan(_sebelumnya: StatusAksiNota, formData: FormData): Promise<StatusAksiNota> {
  const isian = bacaTokenVersi(formData);
  if ("pesan" in isian) return isian;

  const catatanMentah = formData.get("catatan");
  const catatan = typeof catatanMentah === "string" ? catatanMentah.trim() : "";
  if (catatan.length > 500) return { pesan: "Catatan terlalu panjang." };

  const produk = formData.getAll("produk");
  const sisa = formData.getAll("sisa");
  if (sisa.length !== produk.length) return { pesan: "Isi jumlah kembali untuk setiap produk." };
  const menurutToko = new Map<string, number>();
  for (let i = 0; i < produk.length; i++) {
    const nama = produk[i];
    const nilai = bilanganBulat(sisa[i]);
    if (typeof nama !== "string" || nama === "" || nilai === undefined) {
      return { pesan: "Jumlah kembali harus bilangan bulat 0 atau lebih." };
    }
    if (menurutToko.has(nama)) return { pesan: "Ada produk yang tercantum lebih dari sekali." };
    menurutToko.set(nama, nilai);
  }

  const nota = await lihatTautan(isian.token);
  if (!nota) return { pesan: PESAN_TAUTAN };
  // Jumlah kembali versi UMKM per produk (produk dengan dua harga dijumlahkan).
  const versiUmkm = new Map<string, number>();
  for (const b of nota.baris) versiUmkm.set(b.nama, (versiUmkm.get(b.nama) ?? 0) + b.dititip - b.terjual);

  const kalimat: string[] = [];
  for (const [nama, umkm] of [...versiUmkm].sort(([x], [y]) => x.localeCompare(y, "id"))) {
    const toko = menurutToko.get(nama);
    if (toko !== undefined && toko !== umkm) {
      kalimat.push(`${nama}: kembali menurut toko ${toko}, versi UMKM ${umkm}.`);
    }
  }
  // Titik di akhir catatan dibuang agar tidak menjadi "..".
  const catatanBersih = catatan.replace(/[.\s]+$/, "");
  if (catatanBersih) kalimat.push(`Catatan: ${catatanBersih}.`);
  if (kalimat.length === 0) return { pesan: "Ubah jumlah kembali atau tulis catatan dulu." };
  const alasan = kalimat.join(" ");
  if (alasan.length > 500) return { pesan: "Catatan terlalu panjang." };

  const hasil = await sanggahLewatTautanRpc(isian.token, isian.versi, alasan);
  if (!hasil.ok) return { pesan: hasil.pesan };
  redirect(`/n/${isian.token}?berhasil=sanggah`);
}

// Tanpa bukti (keputusan 12 Des): hanya metode dan catatan.
export async function tandaiBayarLewatTautan(_sebelumnya: StatusBayar, formData: FormData): Promise<StatusBayar> {
  const token = formData.get("token");
  if (!adalahToken(token)) return { pesan: PESAN_TAUTAN };
  const metode = formData.get("metode");
  if (!adalahMetode(metode)) return { pesan: "Pilih cara bayar: tunai atau transfer." };
  const catatanMentah = formData.get("catatan");
  const catatan = typeof catatanMentah === "string" ? catatanMentah.trim() : "";
  if (catatan.length > 500) return { pesan: "Catatan paling panjang 500 huruf." };

  const hasil = await tandaiBayarLewatTautanRpc(token, metode, catatan === "" ? undefined : catatan);
  if (!hasil.ok) return { pesan: hasil.pesan };
  redirect(`/n/${token}?berhasil=bayar`);
}

// Klaim profil toko mandiri oleh akun toko yang sedang masuk. Memakai klien server pengguna
// (bukan admin): klaim_toko_mandiri memeriksa sendiri peran toko, profil toko, dan tautan.
export async function klaimTokoMandiri(_sebelumnya: StatusAksiNota, formData: FormData): Promise<StatusAksiNota> {
  const token = formData.get("token");
  if (!adalahToken(token)) return { pesan: PESAN_TAUTAN };
  const supabase = await buatKlienServer();
  const { error } = await supabase.rpc("klaim_toko_mandiri", { p_token: token });
  if (error) {
    if (error.code === "P0001" || error.code === "22023") return { pesan: error.message };
    if (error.code === "42501") return { pesan: "Kamu tidak punya akses untuk melakukan ini." };
    return { pesan: "Gagal menyimpan. Periksa koneksi internet, lalu coba lagi." };
  }
  redirect(`/n/${token}/klaim?berhasil=1`);
}
