import { randomBytes } from "node:crypto";
import { expect, test } from "@playwright/test";
import { antar, aturStepper, buatKonteks, cekSemuaTab, masuk, salinTautan, terlihat, TOKO_UJI } from "./bantu";

// Tautan nota WA (/n/<token>). Dijalankan setelah alur emas atau di database yang baru di-reset:
// setiap tes mengantar barangnya sendiri dulu sehingga ada barang di rak untuk dihitung.

test("token tidak berlaku menampilkan Tautan tidak berlaku", async ({ browser }) => {
  const konteks = await buatKonteks(browser);
  const page = await konteks.newPage();
  await page.goto(`/n/${randomBytes(24).toString("hex")}`);
  await expect(page.getByRole("heading", { name: "Tautan tidak berlaku" })).toBeVisible();
  await expect(page.getByText("Minta tautan baru ke UMKM yang mengirim nota ini.")).toBeVisible();
  await konteks.close();
});

test("tautan nota toko terdaftar hanya bisa dilihat tanpa login", async ({ browser }) => {
  const kUmkm = await buatKonteks(browser, { lokasi: true, clipboard: true });
  const umkm = await kUmkm.newPage();
  let jalur = "";

  await test.step("UMKM antar dan hitung sisa ke Kedai Uji (nota baru)", async () => {
    await masuk(umkm, "umkm");
    await antar(umkm, TOKO_UJI, { "Keripik Tempe": 5 });
    await terlihat(umkm.getByRole("link", { name: "Hitung sisa" })).click();
    await expect(umkm.getByRole("heading", { name: "Hitung sisa", level: 1 })).toBeVisible();
    await cekSemuaTab(umkm);
    await terlihat(umkm.getByRole("button", { name: "Kirim ke toko untuk konfirmasi" })).click();
    await umkm.waitForURL(/\/umkm\/nota\/[0-9a-f-]{36}/);
    await expect(umkm.getByText("Toko membuka tautan lalu masuk ke akunnya untuk menanggapi.")).toBeVisible();
  });

  await test.step("Salin tautan", async () => {
    jalur = await salinTautan(umkm);
    // Token tidak boleh masuk alamat halaman UMKM.
    expect(umkm.url()).not.toContain(jalur.slice(3));
  });

  await test.step("Buka tautan tanpa login: hanya tombol masuk, tanpa aksi", async () => {
    const kTamu = await buatKonteks(browser);
    const tamu = await kTamu.newPage();
    await tamu.goto(jalur);
    await expect(tamu.getByRole("heading", { name: "Konfirmasi hitung sisa", level: 1 })).toBeVisible();
    await expect(tamu.getByRole("link", { name: "Masuk untuk menanggapi" })).toBeVisible();
    await expect(tamu.getByRole("button", { name: "Sesuai, konfirmasi" })).toHaveCount(0);
    await expect(tamu.getByRole("button", { name: "Ada yang tidak sesuai" })).toHaveCount(0);
    await kTamu.close();
  });

  await kUmkm.close();
});

test("toko mandiri mengonfirmasi lewat tautan tanpa login", async ({ browser }) => {
  const kUmkm = await buatKonteks(browser, { lokasi: true, clipboard: true });
  const umkm = await kUmkm.newPage();
  // Nama unik agar tes dapat diulang tanpa reset.
  const namaToko = `Warung Uji ${Date.now().toString().slice(-6)}`;
  let kemitraanId = "";
  let jalur = "";

  await test.step("UMKM mencatat toko mandiri dengan Keripik Tempe", async () => {
    await masuk(umkm, "umkm");
    await umkm.goto("/umkm/toko-mandiri/baru");
    await expect(umkm.getByRole("heading", { name: "Catat toko mandiri", level: 1 })).toBeVisible();
    await umkm.getByLabel("Nama toko").fill(namaToko);
    await umkm.getByRole("checkbox", { name: /Keripik Tempe/ }).check();
    await terlihat(umkm.getByRole("button", { name: "Simpan toko" })).click();
    await umkm.waitForURL(/\/umkm\/toko-mandiri\/[0-9a-f-]{36}/);
    kemitraanId = new URL(umkm.url()).pathname.split("/").pop() ?? "";
  });

  await test.step("antar 10 dan hitung sisa 7", async () => {
    await antar(umkm, namaToko, { "Keripik Tempe": 10 }, kemitraanId);
    await umkm.goto(`/umkm/titipan/${kemitraanId}/hitung`);
    await expect(umkm.getByRole("heading", { name: "Hitung sisa", level: 1 })).toBeVisible();
    await aturStepper(umkm, "Sisa di rak", 7);
    await terlihat(umkm.getByRole("button", { name: "Kirim ke toko untuk konfirmasi" })).click();
    await umkm.waitForURL(/\/umkm\/nota\/[0-9a-f-]{36}/);
    await expect(umkm.getByText("Toko dapat membuka tautan dan mengonfirmasi tanpa akun.")).toBeVisible();
    jalur = await salinTautan(umkm);
  });

  await test.step("toko mandiri membuka tautan tanpa login dan mengonfirmasi", async () => {
    const kTamu = await buatKonteks(browser);
    const tamu = await kTamu.newPage();
    await tamu.goto(jalur);
    await expect(tamu.getByRole("heading", { name: "Konfirmasi hitung sisa" })).toBeVisible();
    await tamu.getByRole("button", { name: "Sesuai, konfirmasi" }).click();
    await expect(tamu.getByText("Nota dikonfirmasi. Terima kasih.")).toBeVisible();
    await expect(tamu.getByRole("heading", { name: "Nota setoran" })).toBeVisible();
    await kTamu.close();
  });

  await kUmkm.close();
});
