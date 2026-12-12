"use server";

// Server Actions auth. Keamanan yang dipakai:
// - Kata sandi dikirim ke Supabase Auth lewat HTTPS dan disimpan sebagai hash bcrypt
//   (tidak pernah disimpan atau dicatat oleh aplikasi ini).
// - Sesi = access token JWT (1 jam) + refresh token sekali pakai, di cookie SameSite=Lax.
//   Setiap permintaan memverifikasi JWT lewat getClaims (proxy.ts dan server/auth/sesi.ts).
// - Next.js menolak Server Action yang dikirim dari origin lain (perlindungan CSRF bawaan).
// - Pesan galat login tidak membedakan "email tidak ada" dan "sandi salah", dan permintaan
//   lupa sandi selalu dijawab sama, agar daftar email pengguna tidak bisa ditebak.

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { adalahPeran, amankanLanjut, berandaUntuk } from "@/lib/auth/peran";
import {
  galatPerKolom,
  skemaAturSandi,
  skemaDaftar,
  skemaLupaSandi,
  skemaMasuk,
  type KolomAturSandi,
  type KolomDaftar,
  type KolomLupaSandi,
  type KolomMasuk,
  type StatusForm,
} from "@/lib/auth/skema";
import { ambilPengguna, wajibMasuk } from "@/server/auth/sesi";
import { buatKlienServer } from "@/server/supabase/server";
import { pilihAsalSitus } from "@/lib/auth/asal-situs";

function teksDari(formData: FormData, nama: string): string {
  const nilai = formData.get(nama);
  return typeof nilai === "string" ? nilai : "";
}

async function asalSitus(): Promise<string> {
  return pilihAsalSitus(process.env.NEXT_PUBLIC_SITE_URL, (await headers()).get("origin"));
}

export async function masuk(
  _sebelumnya: StatusForm<KolomMasuk>,
  formData: FormData,
): Promise<StatusForm<KolomMasuk>> {
  const nilai = { email: teksDari(formData, "email") };
  const hasil = skemaMasuk.safeParse({ email: nilai.email, kataSandi: teksDari(formData, "kataSandi") });
  if (!hasil.success) return { galat: galatPerKolom<KolomMasuk>(hasil.error), nilai };

  const supabase = await buatKlienServer();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: hasil.data.email,
    password: hasil.data.kataSandi,
  });

  if (error || !data.user) {
    if (error?.code === "email_not_confirmed") {
      return { pesan: "Email belum dikonfirmasi. Buka tautan konfirmasi di kotak masuk emailmu.", nilai };
    }
    if (error?.status === 429) {
      return { pesan: "Terlalu banyak percobaan masuk. Tunggu beberapa menit, lalu coba lagi.", nilai };
    }
    return { pesan: "Email atau kata sandi salah.", nilai };
  }

  const { data: profil } = await supabase
    .from("profiles")
    .select("peran, is_admin")
    .eq("id", data.user.id)
    .maybeSingle();
  const peranTersimpan = profil?.peran;
  const peran = adalahPeran(peranTersimpan) ? peranTersimpan : null;
  // Akun admin tidak punya peran UMKM/toko, jadi berandanya panel admin.
  const admin = profil?.is_admin === true;

  const lanjut = amankanLanjut(teksDari(formData, "lanjut"));
  redirect(lanjut && (peran || admin) ? lanjut : admin && !peran ? "/admin" : berandaUntuk(peran));
}

export async function daftar(
  _sebelumnya: StatusForm<KolomDaftar>,
  formData: FormData,
): Promise<StatusForm<KolomDaftar>> {
  const nilai = {
    nama: teksDari(formData, "nama"),
    noWa: teksDari(formData, "noWa"),
    email: teksDari(formData, "email"),
  };
  const hasil = skemaDaftar.safeParse({ ...nilai, kataSandi: teksDari(formData, "kataSandi") });
  if (!hasil.success) return { galat: galatPerKolom<KolomDaftar>(hasil.error), nilai };

  const { nama, noWa, email, kataSandi } = hasil.data;
  const asal = await asalSitus();

  const supabase = await buatKlienServer();
  const { data, error } = await supabase.auth.signUp({
    email,
    password: kataSandi,
    options: {
      // Dibaca trigger privat.tangani_pengguna_baru untuk membuat profil.
      // Peran tidak dikirim: isian daftar sama untuk kedua peran, jadi peran dipilih
      // sesudahnya di /pilih-peran, tepat sebelum form profil yang berbeda per peran.
      data: { nama, no_wa: noWa },
      emailRedirectTo: asal ? `${asal}/auth/konfirmasi` : undefined,
    },
  });

  if (error) {
    if (error.code === "user_already_exists" || error.code === "email_exists") {
      return { pesan: "Email ini sudah terdaftar. Silakan masuk.", nilai };
    }
    if (error.code === "weak_password") {
      return { galat: { kataSandi: "Kata sandi terlalu lemah. Gunakan kombinasi huruf dan angka." }, nilai };
    }
    if (error.status === 429) {
      return { pesan: "Terlalu banyak percobaan. Tunggu beberapa menit, lalu coba lagi.", nilai };
    }
    return { pesan: "Pendaftaran gagal. Coba lagi beberapa saat lagi.", nilai };
  }

  // Konfirmasi email aktif (proyek cloud): sesi baru ada setelah tautan di email dibuka.
  if (!data.session) {
    return {
      berhasil: true,
      pesan: `Kami mengirim tautan konfirmasi ke ${email}. Buka tautan itu untuk melanjutkan.`,
    };
  }

  redirect("/pilih-peran");
}

export async function pilihPeran(formData: FormData): Promise<void> {
  const pengguna = await wajibMasuk("/pilih-peran");
  if (pengguna.peran) redirect(berandaUntuk(pengguna.peran));

  const peran = formData.get("peran");
  if (!adalahPeran(peran)) redirect("/pilih-peran");

  const supabase = await buatKlienServer();
  // Fungsi database hanya mengisi peran yang masih kosong milik pengguna ini.
  const { error } = await supabase.rpc("pilih_peran", { p_peran: peran });
  if (error) {
    const terbaru = await ambilPengguna();
    redirect(berandaUntuk(terbaru?.peran ?? null));
  }

  redirect(`/${peran}/mulai`);
}

export async function mintaAturUlangSandi(
  _sebelumnya: StatusForm<KolomLupaSandi>,
  formData: FormData,
): Promise<StatusForm<KolomLupaSandi>> {
  const nilai = { email: teksDari(formData, "email") };
  const hasil = skemaLupaSandi.safeParse(nilai);
  if (!hasil.success) return { galat: galatPerKolom<KolomLupaSandi>(hasil.error), nilai };

  const asal = await asalSitus();
  const supabase = await buatKlienServer();
  const { error } = await supabase.auth.resetPasswordForEmail(hasil.data.email, {
    redirectTo: asal ? `${asal}/auth/konfirmasi?lanjut=/atur-sandi` : undefined,
  });

  if (error?.status === 429) {
    return { pesan: "Permintaan terlalu sering. Tunggu sebentar, lalu coba lagi.", nilai };
  }

  // Jawaban sama untuk email terdaftar maupun tidak.
  return {
    berhasil: true,
    pesan: `Kalau ${hasil.data.email} terdaftar, kami sudah mengirim tautan untuk membuat kata sandi baru. Periksa juga folder spam.`,
  };
}

export async function aturSandi(
  _sebelumnya: StatusForm<KolomAturSandi>,
  formData: FormData,
): Promise<StatusForm<KolomAturSandi>> {
  const pengguna = await wajibMasuk("/atur-sandi");

  const hasil = skemaAturSandi.safeParse({
    kataSandi: teksDari(formData, "kataSandi"),
    ulangiSandi: teksDari(formData, "ulangiSandi"),
  });
  if (!hasil.success) return { galat: galatPerKolom<KolomAturSandi>(hasil.error) };

  const supabase = await buatKlienServer();
  const { error } = await supabase.auth.updateUser({ password: hasil.data.kataSandi });

  if (error) {
    if (error.code === "same_password") {
      return { galat: { kataSandi: "Kata sandi baru harus berbeda dari yang lama." } };
    }
    if (error.code === "weak_password") {
      return { galat: { kataSandi: "Kata sandi terlalu lemah. Gunakan kombinasi huruf dan angka." } };
    }
    if (error.code === "reauthentication_needed") {
      return { pesan: "Demi keamanan, keluar lalu masuk lagi sebelum mengganti kata sandi." };
    }
    return { pesan: "Kata sandi gagal diganti. Coba lagi beberapa saat lagi." };
  }

  // Keluarkan sesi di perangkat lain; perangkat ini tetap masuk.
  await supabase.auth.signOut({ scope: "others" });
  redirect(berandaUntuk(pengguna.peran));
}

export async function keluar(): Promise<void> {
  const supabase = await buatKlienServer();
  // "local": hanya perangkat ini. Sesi di HP lain tidak ikut keluar.
  await supabase.auth.signOut({ scope: "local" });
  redirect("/masuk");
}
