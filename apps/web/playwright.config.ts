import { defineConfig } from "@playwright/test";
import { OPSI_HP } from "./e2e/bantu";

// Tes end-to-end alur emas TitipJual. Prasyarat: Supabase lokal menyala dan baru di-reset
// (npx supabase db reset), karena tes memakai pasangan akun e2e dari supabase/seed_e2e.sql dan
// mengharapkan pasangan itu belum punya pengantaran. Aplikasi dijalankan otomatis bila belum menyala di localhost:3000.
export default defineConfig({
  testDir: "e2e",
  workers: 1,
  fullyParallel: false,
  // Alur emas melewati banyak halaman; beri waktu cukup untuk kompilasi dev pertama.
  timeout: 240_000,
  // Tindakan dan expect gagal dalam 15 detik agar pesan menunjuk langkah yang salah, bukan batas
  // waktu tes. Navigasi diberi 30 detik untuk kompilasi halaman pertama di mode dev.
  expect: { timeout: 15_000 },
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: "http://localhost:3000",
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  webServer: {
    command: "npm run dev",
    url: "http://localhost:3000",
    reuseExistingServer: true,
    timeout: 180_000,
  },
  projects: [
    {
      name: "hp",
      use: { ...OPSI_HP },
    },
  ],
});
