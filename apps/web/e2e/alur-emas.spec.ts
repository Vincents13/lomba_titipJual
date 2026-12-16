import { expect, test } from "@playwright/test";
import { aturStepper, barisProduk, buatKonteks, idNotaDari, isiJumlah, masuk, terlihat, titip, TOKO_UJI } from "./bantu";

// Alur emas v2 (docs/SERAH-TERIMA-TitipJual.md) dengan pasangan akun e2e (Dapur Uji – Kedai Uji,
// supabase/seed_e2e.sql) di database yang baru di-reset:
// titipan pertama → toko menerima → kunjungan → toko menyanggah → UMKM merevisi → toko
// mengonfirmasi → toko membayar tagihan → UMKM menerima uang → tagihan lunas.
// Angka: Keripik Tempe setor Rp9.600, Rempeyek Kacang setor Rp8.000.
//   Kunjungan: Keripik diantar 30, kembali 10 → laku 20 → Rp192.000;
//              Rempeyek diantar 20, kembali 20 → laku 0.
//   Revisi: Keripik kembali 8 → laku 22 → Rp211.200.
test("alur emas v2: titip sampai tagihan lunas", async ({ browser }) => {
  const kUmkm = await buatKonteks(browser, { lokasi: true });
  const kToko = await buatKonteks(browser);
  const umkm = await kUmkm.newPage();
  const toko = await kToko.newPage();
  let idNota = "";

  await test.step("masuk sebagai UMKM dan toko uji", async () => {
    await masuk(umkm, "umkm");
    await masuk(toko, "toko");
  });

  await test.step("a. UMKM titip Keripik 30 dan Rempeyek 20 ke Kedai Uji lewat Jelajah", async () => {
    await titip(umkm, TOKO_UJI, { "Keripik Tempe": 30, "Rempeyek Kacang": 20 });
  });

  await test.step("b. Toko menerima titipan pertama dari Beranda", async () => {
    await toko.goto("/toko");
    await expect(toko.getByRole("heading", { name: "Titipan baru" })).toBeVisible();
    await terlihat(toko.getByRole("button", { name: "Terima", exact: true })).click();
    await expect(toko.getByRole("button", { name: "Terima", exact: true })).toHaveCount(0);
  });

  await test.step("c. UMKM kunjungan: Keripik kembali 10, Rempeyek kembali 20", async () => {
    await umkm.goto("/umkm");
    await terlihat(umkm.getByRole("link", { name: "Kunjungan", exact: true })).click();
    await expect(umkm.getByRole("heading", { name: "1. Hitung produk" })).toBeVisible();
    // Dua produk, masa titip belum habis: keduanya dipilih manual (keputusan 16 Des).
    const keripik = barisProduk(umkm, "Keripik Tempe").first();
    const rempeyek = barisProduk(umkm, "Rempeyek Kacang").first();
    await keripik.getByRole("checkbox", { name: "Hitung hari ini" }).check();
    await rempeyek.getByRole("checkbox", { name: "Hitung hari ini" }).check();
    await isiJumlah(keripik, "Dibawa pulang", 10);
    await isiJumlah(rempeyek, "Dibawa pulang", 20);
    await umkm.getByRole("checkbox", { name: "Isi ulang" }).uncheck();
    await expect(terlihat(umkm.getByText("Rp192.000", { exact: true }))).toBeVisible();
    await terlihat(umkm.getByRole("button", { name: "Simpan & minta konfirmasi" })).click();

    await umkm.waitForURL(/\/umkm\/nota\/[0-9a-f-]{36}/);
    await expect(umkm.getByText(`Kunjungan tersimpan dan dikirim ke ${TOKO_UJI} untuk dikonfirmasi.`)).toBeVisible();
    idNota = idNotaDari(umkm.url());
  });

  await test.step("d. Toko menyanggah: Keripik kembali menurut toko 8", async () => {
    await toko.goto(`/toko/nota/${idNota}`);
    await expect(toko.getByRole("heading", { name: "Konfirmasi kunjungan", level: 1 })).toBeVisible();
    await terlihat(toko.getByRole("button", { name: "Ada yang tidak sesuai" })).click();
    const lembar = toko.getByRole("dialog", { name: "Barang belum laku menurut toko" });
    await aturStepper(lembar, "Keripik Tempe", 8);
    await lembar.getByLabel("Catatan").fill("Dua bungkus Keripik masih di gudang belakang.");
    await lembar.getByRole("button", { name: "Kirim selisih ke UMKM" }).click();
    await expect(toko.getByText("Selisih terkirim ke UMKM.")).toBeVisible();
  });

  await test.step("e. UMKM merevisi: Keripik kembali 8", async () => {
    await umkm.goto(`/umkm/nota/${idNota}`);
    await expect(terlihat(umkm.getByText(/belum laku .*menurut toko 8/))).toBeVisible();
    await terlihat(umkm.getByRole("link", { name: "Revisi kunjungan" })).click();
    await isiJumlah(barisProduk(umkm, "Keripik Tempe").first(), "Dibawa pulang", 8);
    await umkm.getByLabel("Alasan revisi").fill("Dicek ulang bersama toko, Keripik kembali 8.");
    await terlihat(umkm.getByRole("button", { name: "Kirim revisi" })).click();
    await expect(umkm.getByText(/Revisi versi 2 terkirim/)).toBeVisible();
    await expect(terlihat(umkm.getByText("Rp211.200", { exact: true }))).toBeVisible();
  });

  await test.step("f. Toko mengonfirmasi versi 2, lalu membayar tagihan tunai", async () => {
    await toko.goto(`/toko/nota/${idNota}`);
    await terlihat(toko.getByRole("button", { name: "Sesuai, konfirmasi" })).click();
    await expect(toko.getByText(/Kunjungan dikonfirmasi\. Masuk tagihan/)).toBeVisible();
    await terlihat(toko.getByRole("link", { name: "Buka tagihan" })).click();
    await expect(toko.getByRole("heading", { name: /^Tagihan /, level: 1 })).toBeVisible();
    await expect(terlihat(toko.getByText("Rp211.200", { exact: true }))).toBeVisible();
    await toko.getByRole("group", { name: "Metode pembayaran" }).getByText("Tunai", { exact: true }).click();
    await terlihat(toko.getByRole("button", { name: "Tandai sudah dibayar" })).click();
    await expect(toko.getByText("Tercatat sudah dibayar. Menunggu UMKM menandai uang diterima.")).toBeVisible();
  });

  await test.step("g. UMKM menerima uang: tagihan lunas", async () => {
    await umkm.goto(`/umkm/tagihan/${idNota}`);
    await terlihat(umkm.getByRole("button", { name: "Uang sudah diterima" })).click();
    // Tunggu aksi selesai (tombol hilang) sebelum memuat ulang, supaya permintaannya tidak terputus.
    await expect(umkm.getByRole("button", { name: "Uang sudah diterima" })).toHaveCount(0);
    await umkm.reload();
    await expect(terlihat(umkm.getByText("Lunas", { exact: true }))).toBeVisible();
  });

  await test.step("h. Laporan UMKM bulan ini mencatat pendapatan Rp211.200", async () => {
    await umkm.goto("/umkm/laporan?periode=bulan");
    await expect(terlihat(umkm.getByText("Rp211.200").first())).toBeVisible();
  });

  await kUmkm.close();
  await kToko.close();
});
