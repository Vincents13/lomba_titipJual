import { expect, test } from "@playwright/test";
import {
  antar,
  aturStepper,
  buatKonteks,
  idNotaDari,
  masuk,
  nomorNota,
  terlihat,
  TOKO_UJI,
} from "./bantu";

// Alur emas dengan pasangan akun e2e (Dapur Uji – Kedai Uji, supabase/seed_e2e.sql) di database yang baru di-reset:
// antar → hitung sisa → toko menyanggah → UMKM merevisi → toko mengonfirmasi → toko menandai
// bayar → UMKM menerima uang → nota lunas, rak dan Mitra saya sesuai.
// Angka: Keripik Tempe setor Rp9.600, Rempeyek Kacang setor Rp8.000.
//   Hitung awal: Keripik 30 − sisa 8 − retur 2 = laku 20 → Rp192.000; Rempeyek sisa 20 → laku 0.
//   Revisi: Keripik sisa 6 → laku 22 → Rp211.200.
test("alur emas: antar sampai lunas", async ({ browser }) => {
  const kUmkm = await buatKonteks(browser, { lokasi: true });
  const kToko = await buatKonteks(browser);
  const umkm = await kUmkm.newPage();
  const toko = await kToko.newPage();
  let idNota = "";
  let nomor = "";

  await test.step("masuk sebagai UMKM dan toko uji", async () => {
    await masuk(umkm, "umkm");
    await masuk(toko, "toko");
  });

  await test.step("a. UMKM antar Keripik Tempe 30 dan Rempeyek Kacang 20 ke Kedai Uji", async () => {
    await antar(umkm, TOKO_UJI, { "Keripik Tempe": 30, "Rempeyek Kacang": 20 });
  });

  await test.step("b. UMKM hitung sisa: Keripik sisa 8 retur 2, Rempeyek sisa 20", async () => {
    await terlihat(umkm.getByRole("link", { name: "Hitung sisa" })).click();
    await expect(umkm.getByRole("heading", { name: "Hitung sisa", level: 1 })).toBeVisible();
    await umkm.getByRole("tab", { name: /Keripik Tempe/ }).click();
    await aturStepper(umkm, "Sisa di rak", 8);
    await aturStepper(umkm, "Retur", 2);
    await umkm.getByRole("tab", { name: /Rempeyek Kacang/ }).click();
    await aturStepper(umkm, "Sisa di rak", 20);
    await terlihat(umkm.getByRole("button", { name: "Kirim ke toko untuk konfirmasi" })).click();

    await umkm.waitForURL(/\/umkm\/nota\/[0-9a-f-]{36}/);
    await expect(umkm.getByText(`Nota terkirim ke ${TOKO_UJI} untuk dikonfirmasi.`)).toBeVisible();
    await expect(terlihat(umkm.getByText("Rp192.000", { exact: true }))).toBeVisible();
    idNota = idNotaDari(umkm.url());
    nomor = await nomorNota(umkm);
  });

  await test.step("c. Toko menyanggah dari Setoran: Keripik sisa menurut toko 6", async () => {
    await toko.goto("/toko/setoran");
    await expect(toko.getByRole("heading", { name: "Setoran", level: 1 })).toBeVisible();
    const baris = terlihat(toko.getByRole("link", { name: new RegExp(nomor) }));
    await expect(baris).toContainText("Perlu dikonfirmasi");
    await baris.click();
    await expect(toko.getByRole("heading", { name: "Konfirmasi hitung sisa", level: 1 })).toBeVisible();

    await terlihat(toko.getByRole("button", { name: "Ada yang tidak sesuai" })).click();
    const lembar = toko.getByRole("dialog", { name: "Sisa di rak menurut toko" });
    await aturStepper(lembar, "Keripik Tempe", 6);
    await lembar.getByLabel("Catatan").fill("Dua bungkus Keripik ada di gudang belakang.");
    await lembar.getByRole("button", { name: "Kirim selisih ke UMKM" }).click();
    await expect(toko.getByText("Selisih terkirim ke UMKM.")).toBeVisible();
  });

  await test.step("d. UMKM melihat sanggahan lalu merevisi: Keripik sisa 6", async () => {
    await umkm.goto(`/umkm/nota/${idNota}`);
    await expect(umkm.getByRole("heading", { name: "Nota setoran", level: 1 })).toBeVisible();
    await expect(terlihat(umkm.getByText(/sisa di rak menurut toko 6/))).toBeVisible();
    await terlihat(umkm.getByRole("link", { name: "Revisi hitungan" })).click();
    await expect(umkm).toHaveTitle(/Revisi hitungan/);

    await umkm.getByRole("tab", { name: /Keripik Tempe/ }).click();
    await aturStepper(umkm, "Sisa di rak", 6);
    await umkm.getByLabel("Alasan revisi").fill("Dicek ulang bersama toko, sisa Keripik 6.");
    await terlihat(umkm.getByRole("button", { name: "Kirim revisi ke toko" })).click();

    await expect(umkm.getByText(/Revisi versi 2 terkirim/)).toBeVisible();
    await expect(terlihat(umkm.getByText(/Versi 2/))).toBeVisible();
    await expect(terlihat(umkm.getByText("Rp211.200", { exact: true }))).toBeVisible();
  });

  await test.step("e. Toko mengonfirmasi versi 2", async () => {
    await toko.goto(`/toko/nota/${idNota}`);
    await expect(toko.getByRole("heading", { name: "Konfirmasi hitung sisa", level: 1 })).toBeVisible();
    await terlihat(toko.getByRole("button", { name: "Sesuai, konfirmasi" })).click();
    await expect(toko.getByText(/Nota dikonfirmasi\./)).toBeVisible();
  });

  await test.step("f. Toko menandai sudah dibayar tunai", async () => {
    await terlihat(toko.getByRole("button", { name: "Tandai sudah dibayar" })).click();
    const lembar = toko.getByRole("dialog", { name: `Bayar nota ${nomor}` });
    await lembar.getByRole("group", { name: "Metode pembayaran" }).getByText("Tunai", { exact: true }).click();
    await lembar.getByRole("button", { name: "Tandai sudah dibayar" }).click();
    await expect(toko.getByText(/Pembayaran ditandai\./)).toBeVisible();
  });

  await test.step("g. UMKM menerima uang: nota lunas dan riwayat lengkap", async () => {
    await umkm.goto(`/umkm/nota/${idNota}`);
    await expect(umkm.getByRole("heading", { name: "Nota setoran", level: 1 })).toBeVisible();
    await terlihat(umkm.getByRole("button", { name: "Uang sudah diterima" })).click();
    await expect(terlihat(umkm.getByText("Lunas", { exact: true }))).toBeVisible();
    for (const peristiwa of [
      "Nota terbit",
      "Disanggah toko",
      "Direvisi (versi 2)",
      "Dikonfirmasi toko",
      "Toko menandai bayar",
      "Uang diterima",
    ]) {
      await expect(umkm.getByText(peristiwa, { exact: true })).toBeVisible();
    }
  });

  await test.step("h. UMKM Titipan: Keripik 6 dan Rempeyek 20 di rak, hitung sisa bisa dibuka lagi", async () => {
    await umkm.goto("/umkm/titipan");
    await expect(umkm.getByRole("heading", { name: "Titipan", level: 1 })).toBeVisible();
    // Nama dan jumlah tergabung tanpa spasi di teks ("Keripik Tempe6 bungkus"), jadi \b tidak
    // bisa dipakai. Satuan bawaan produk seed adalah "bungkus".
    await expect(umkm.getByRole("listitem").filter({ hasText: "Keripik Tempe" })).toContainText(/(^|\D)6 bungkus/);
    await expect(umkm.getByRole("listitem").filter({ hasText: "Rempeyek Kacang" })).toContainText(/(^|\D)20 bungkus/);
    await terlihat(umkm.getByRole("link", { name: "Hitung sisa" })).click();
    await expect(terlihat(umkm.getByRole("button", { name: "Kirim ke toko untuk konfirmasi" }))).toBeVisible();
    await expect(umkm.getByText(/masih menunggu konfirmasi toko/)).toHaveCount(0);
  });

  await test.step("i. Mitra saya: Kedai Uji laku 22", async () => {
    await umkm.goto("/umkm/mitra");
    await expect(umkm.getByRole("heading", { name: "Mitra saya", level: 1 })).toBeVisible();
    await expect(terlihat(umkm.getByRole("link", { name: new RegExp(TOKO_UJI) }))).toContainText("22 dari 24");
  });

  await kUmkm.close();
  await kToko.close();
});
