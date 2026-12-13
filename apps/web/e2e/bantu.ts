import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, type Browser, type BrowserContext, type Locator, type Page } from "@playwright/test";

// Pembantu tes end-to-end. Pemilih memakai peran, label, dan teks yang terlihat pengguna.

export const BASE_URL = "http://localhost:3000";

// Proyek "hp": layar 390×844, zona waktu dan bahasa Indonesia.
export const OPSI_HP = {
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  locale: "id-ID",
  timezoneId: "Asia/Jakarta",
} as const;

// Pasangan akun khusus e2e dari supabase/seed_e2e.sql (Dapur Uji – Kedai Uji): produk, harga, dan
// pin sama dengan pasangan demo, tetapi tanpa riwayat. Akun demo tidak dipakai karena
// seed_ramai.sql mengisinya dengan pengantaran dan nota. Kata sandinya sama dengan akun demo
// (dibagikan ke juri, bukan rahasia).
export const TOKO_UJI = "Kedai Uji";
// Kata sandi dibaca dari supabase/seed.sql (variabel v_sandi) agar tes tidak rusak bila kata sandi
// demo diganti. Playwright dijalankan dari apps/web.
const SANDI_DEMO = (() => {
  // `npm run e2e` dari root maupun `npx playwright test` dari apps/web berjalan di apps/web.
  const seed = readFileSync(resolve(process.cwd(), "../../supabase/seed.sql"), "utf8");
  const cocok = seed.match(/v_sandi constant text := '([^']+)'/);
  if (!cocok) throw new Error("Kata sandi demo (v_sandi) tidak ditemukan di supabase/seed.sql.");
  return cocok[1];
})();
export const AKUN = {
  umkm: { email: "e2e.umkm@contoh.test", sandi: SANDI_DEMO },
  toko: { email: "e2e.toko@contoh.test", sandi: SANDI_DEMO },
} as const;

// Pin Kedai Uji di seed_e2e (simpan_profil_toko -7.2790, 112.7520): kunjungan tercatat Sesuai lokasi.
export const PIN_KEDAI_UJI = { latitude: -7.279, longitude: 112.752, accuracy: 10 };

// Konteks baru dengan opsi proyek HP. `lokasi`: izin GPS di pin Kedai Uji. `clipboard`: izin
// baca/tulis clipboard (untuk Salin tautan).
export async function buatKonteks(
  browser: Browser,
  { lokasi = false, clipboard = false }: { lokasi?: boolean; clipboard?: boolean } = {},
): Promise<BrowserContext> {
  const izin = [...(lokasi ? ["geolocation"] : []), ...(clipboard ? ["clipboard-read", "clipboard-write"] : [])];
  return browser.newContext({
    ...OPSI_HP,
    baseURL: BASE_URL,
    permissions: izin,
    ...(lokasi ? { geolocation: PIN_KEDAI_UJI } : {}),
  });
}

export async function masuk(page: Page, peran: keyof typeof AKUN): Promise<void> {
  await page.goto("/masuk");
  await expect(page.getByRole("button", { name: "Masuk", exact: true })).toBeVisible();
  await page.getByLabel("Email").fill(AKUN[peran].email);
  await page.getByLabel("Kata sandi", { exact: true }).fill(AKUN[peran].sandi);
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  // Tunggu yang pasti: jalur (bukan URL lengkap, yang bisa memuat ?lanjut=/umkm) diawali area
  // peran, lalu navigasi aplikasi tampil.
  await page.waitForURL((url) => url.pathname === `/${peran}` || url.pathname.startsWith(`/${peran}/`));
  await expect(page.getByRole("navigation", { name: "Navigasi utama mobile" })).toBeVisible();
}

// Elemen pertama yang benar-benar terlihat. Beberapa panel aksi dirender dua kali (HP dan
// laptop) dengan salah satunya disembunyikan.
export function terlihat(locator: Locator): Locator {
  return locator.filter({ visible: true }).first();
}

// Stepper (role="group" bernama label): tekan Tambah/Kurangi sampai angka sama dengan target.
export async function aturStepper(wadah: Page | Locator, label: string, target: number): Promise<void> {
  await aturStepperGrup(terlihat(wadah.getByRole("group", { name: label, exact: true })), label, target);
}

// Buka setiap tab produk di form hitung sisa agar tidak ada yang "Belum dicek".
export async function cekSemuaTab(page: Page): Promise<void> {
  const tab = page.getByRole("tab");
  const jumlah = await tab.count();
  for (let i = 0; i < jumlah; i++) await tab.nth(i).click();
}

// Nomor nota di struk, misalnya NT-0001.
export async function nomorNota(page: Page): Promise<string> {
  const teks = await terlihat(page.getByText(/^NT-\d{4,}$/)).textContent();
  if (!teks) throw new Error("Nomor nota tidak ditemukan.");
  return teks.trim();
}

// Id nota dari alamat /umkm/nota/<id>.
export function idNotaDari(url: string): string {
  const cocok = new URL(url).pathname.match(/\/nota\/([0-9a-f-]{36})/);
  if (!cocok) throw new Error(`Bukan alamat nota: ${url}`);
  return cocok[1];
}

// Antar barang dari form /umkm/titipan/antar. `produk`: nama produk → jumlah.
export async function antar(page: Page, toko: string, produk: Record<string, number>, mitraId?: string): Promise<void> {
  await page.goto(mitraId ? `/umkm/titipan/antar?mitra=${mitraId}` : "/umkm/titipan/antar");
  await expect(page.getByRole("heading", { name: "Buat surat titip", level: 1 })).toBeVisible();
  await page.getByRole("combobox", { name: "Toko tujuan", exact: true }).selectOption({ label: toko });
  const daftar = Object.entries(produk);
  for (const [i, [nama, jumlah]] of daftar.entries()) {
    if (i > 0) await page.getByRole("button", { name: "Tambah produk" }).click();
    // Peran + nama aksesibel: teks <label> kolom wajib memuat "*" (aria-hidden), sehingga
    // getByLabel("Produk", { exact: true }) tidak menemukan apa pun.
    await page.getByRole("combobox", { name: "Produk", exact: true }).nth(i).selectOption({ label: nama });
    const grup = page.getByRole("group", { name: "Jumlah dititip", exact: true }).nth(i);
    await aturStepperGrup(grup, "Jumlah dititip", jumlah);
  }
  await terlihat(page.getByRole("button", { name: "Simpan surat titip" })).click();
  await expect(page.getByText("Surat titip tersimpan.")).toBeVisible();
}

// Stepper tertentu (misalnya baris produk ke-n di form antar).
export async function aturStepperGrup(grup: Locator, label: string, target: number): Promise<void> {
  const angka = grup.getByRole("status");
  for (let i = 0; i < 500; i++) {
    const sekarang = Number((await angka.textContent())?.trim());
    if (sekarang === target) return;
    const arah = sekarang < target ? "Tambah" : "Kurangi";
    await grup.getByRole("button", { name: `${arah} ${label}`, exact: true }).click();
    await expect(angka).toHaveText(String(sekarang < target ? sekarang + 1 : sekarang - 1));
  }
  throw new Error(`Stepper ${label} tidak mencapai ${target}.`);
}

// Salin tautan dari kartu Bagikan di detail nota UMKM, lalu kembalikan jalurnya (/n/<token>).
export async function salinTautan(page: Page): Promise<string> {
  await page.getByRole("button", { name: "Salin tautan" }).click();
  await expect(page.getByText("Tautan disalin.")).toBeVisible();
  const teks = await page.evaluate(() => navigator.clipboard.readText());
  const jalur = new URL(teks).pathname;
  expect(jalur).toMatch(/^\/n\/[0-9a-f]{48}$/);
  return jalur;
}
