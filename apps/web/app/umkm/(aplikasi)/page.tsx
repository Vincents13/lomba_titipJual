import { wajibPeran } from "@/server/auth/sesi";

// Penanda beranda UMKM. Isi beranda (agenda, peringatan) dikerjakan fitur Beranda.
export default async function BerandaUmkm() {
  const pengguna = await wajibPeran("umkm");

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 lg:px-8">
      <h1 className="text-2xl font-bold">Halo, {pengguna.nama}</h1>
      <p className="mt-2 text-redup">Beranda UMKM sedang dibangun.</p>
    </main>
  );
}
