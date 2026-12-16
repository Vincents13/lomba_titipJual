import { randomBytes } from "node:crypto";
import { expect, test } from "@playwright/test";
import { barisProduk, buatKonteks, isiJumlah, masuk, salinTautan, terlihat, titip, TOKO_UJI } from "./bantu";

// Tautan nota WA (/n/<token>) dan toko mandiri (alur v2). Dijalankan setelah alur emas pada
// database yang baru di-reset: kemitraan Dapur Uji – Kedai Uji sudah aktif dan raknya kosong.

test("token tidak berlaku menampilkan Tautan tidak berlaku", async ({ browser }) => {
  const konteks = await buatKonteks(browser);
  const page = await konteks.newPage();
  await page.goto(`/n/${randomBytes(24).toString("hex")}`);
  await expect(page.getByRole("heading", { name: "Tautan tidak berlaku" })).toBeVisible();
  await expect(page.getByText("Minta tautan baru ke UMKM yang mengirim nota ini.")).toBeVisible();
  await konteks.close();
});

test("tautan kunjungan toko terdaftar hanya bisa dilihat tanpa login", async ({ browser }) => {
  const kUmkm = await buatKonteks(browser, { lokasi: true, clipboard: true });
  const umkm = await kUmkm.newPage();
  let jalur = "";

  await test.step("UMKM titip lalu mencatat kunjungan ke Kedai Uji", async () => {
    await masuk(umkm, "umkm");
    await titip(umkm, TOKO_UJI, { "Keripik Tempe": 5, "Rempeyek Kacang": 0 });
    await umkm.goto("/umkm");
    await terlihat(umkm.getByRole("link", { name: "Kunjungan", exact: true })).click();
    await isiJumlah(barisProduk(umkm, "Keripik Tempe").first(), "Dibawa pulang", 2);
    await umkm.getByRole("checkbox", { name: "Isi ulang" }).uncheck();
    await terlihat(umkm.getByRole("button", { name: "Simpan & minta konfirmasi" })).click();
    await umkm.waitForURL(/\/umkm\/nota\/[0-9a-f-]{36}/);
    await expect(umkm.getByText("Toko membuka tautan lalu masuk ke akunnya untuk menanggapi.")).toBeVisible();
  });

  await test.step("Salin tautan", async () => {
    jalur = await salinTautan(umkm);
    expect(umkm.url()).not.toContain(jalur.slice(3));
  });

  await test.step("Buka tautan tanpa login: hanya tombol masuk, tanpa aksi", async () => {
    const kTamu = await buatKonteks(browser);
    const tamu = await kTamu.newPage();
    await tamu.goto(jalur);
    await expect(tamu.getByRole("heading", { name: "Konfirmasi kunjungan", level: 1 })).toBeVisible();
    await expect(tamu.getByRole("link", { name: "Masuk untuk menanggapi" })).toBeVisible();
    await expect(tamu.getByRole("button", { name: "Sesuai, konfirmasi" })).toHaveCount(0);
    await expect(tamu.getByRole("button", { name: "Ada yang tidak sesuai" })).toHaveCount(0);
    await kTamu.close();
  });

  await kUmkm.close();
});

test("kunjungan toko mandiri langsung tercatat dan masuk tagihan", async ({ browser }) => {
  const kUmkm = await buatKonteks(browser, { lokasi: true });
  const umkm = await kUmkm.newPage();
  // Nama unik agar tes dapat diulang tanpa reset.
  const namaToko = `Warung Uji ${Date.now().toString().slice(-6)}`;
  let kemitraanId = "";

  await test.step("UMKM mencatat toko mandiri tanpa kontrak", async () => {
    await masuk(umkm, "umkm");
    await umkm.goto("/umkm/toko-mandiri/baru");
    await umkm.getByLabel("Nama toko").fill(namaToko);
    await terlihat(umkm.getByRole("button", { name: "Simpan toko" })).click();
    await umkm.waitForURL(/\/umkm\/kemitraan\/[0-9a-f-]{36}/);
    kemitraanId = new URL(umkm.url()).pathname.split("/").pop() ?? "";
  });

  await test.step("antar 10 Keripik (rak kosong membuka form pengantaran)", async () => {
    await umkm.goto(`/umkm/kunjungan/${kemitraanId}`);
    await isiJumlah(barisProduk(umkm, "Keripik Tempe").first(), "Jumlah (bungkus)", 10);
    await terlihat(umkm.getByRole("button", { name: "Simpan pengantaran" })).click();
    await umkm.waitForURL((url) => url.pathname === "/umkm");
  });

  await test.step("kunjungan: kembali 3, tanpa konfirmasi toko", async () => {
    await umkm.goto(`/umkm/kunjungan/${kemitraanId}`);
    await isiJumlah(barisProduk(umkm, "Keripik Tempe").first(), "Dibawa pulang", 3);
    await umkm.getByRole("checkbox", { name: "Isi ulang" }).uncheck();
    await terlihat(umkm.getByRole("button", { name: "Simpan kunjungan" })).click();
    await umkm.waitForURL(/\/umkm\/nota\/[0-9a-f-]{36}/);
    await expect(umkm.getByText(`Kunjungan ke ${namaToko} tersimpan dan masuk tagihan.`)).toBeVisible();
  });

  await test.step("tagihan toko mandiri tampil di daftar Tagihan", async () => {
    await umkm.goto("/umkm/tagihan");
    await expect(terlihat(umkm.getByText(namaToko).first())).toBeVisible();
  });

  await kUmkm.close();
});
