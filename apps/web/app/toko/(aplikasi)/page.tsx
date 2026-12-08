import { wajibPeran } from "@/server/auth/sesi";

// Penanda beranda toko. Isi beranda (agenda, peringatan) dikerjakan fitur Beranda.
export default async function BerandaToko() {
  const pengguna = await wajibPeran("toko");

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 lg:px-8">
      <h1 className="text-2xl font-bold">Halo, {pengguna.nama}</h1>
      <p className="mt-2 text-redup">Beranda toko sedang dibangun.</p>
    </main>
  );
}
