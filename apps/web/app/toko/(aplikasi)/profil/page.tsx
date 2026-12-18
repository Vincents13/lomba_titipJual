import type { Metadata } from "next";
import { PesanSekali } from "@/components/ui/pesan-sekali";
import { redirect } from "next/navigation";
import { Halaman, JudulHalaman } from "@/components/alur/bersama";
import { FormSyarat } from "@/components/alur/form-syarat";
import { GaleriToko } from "@/components/alur/galeri-toko";
import { FormProfilToko } from "@/app/toko/mulai/form-profil-toko";
import { wajibPeran } from "@/server/auth/sesi";
import { bacaAsal, tautanAsal } from "@/lib/navigasi/asal";
import { ambilProfilToko } from "@/server/profil/queries";
import { buatKlienServer } from "@/server/supabase/server";

export const metadata: Metadata = { title: "Profil toko · TitipJual" };

// Profil toko satu halaman (keputusan pemilik 15 Des 2026): identitas, lokasi, komisi, dan kategori;
// operasional (menerima titipan, hari dan jam buka); serta galeri foto. Pengganti halaman Syarat titip.
export default async function ProfilToko({ searchParams }: { searchParams: Promise<{ tersimpan?: string; dari?: string }> }) {
  const pengguna = await wajibPeran("toko");
  const [profil, { tersimpan, dari }] = await Promise.all([ambilProfilToko(pengguna.id), searchParams]);
  if (!profil) redirect("/toko/mulai");
  const db = await buatKlienServer();
  const { data: t } = await db.from("toko")
    .select("foto_paths,menerima_titipan,hari_buka,tipe_pengunjung,jam_buka")
    .eq("id", pengguna.id).single();
  const [mulai, tutup] = (t?.jam_buka ?? "08.00–21.00").split("–").map((j) => j.replace(".", ":"));
  const galeri = (t?.foto_paths ?? []).map((jalur) => ({ jalur, url: db.storage.from("toko").getPublicUrl(jalur).data.publicUrl }));

  return (
    <Halaman sempit>
      <JudulHalaman judul="Profil toko" sub="UMKM melihat profil ini di Jelajah sebelum menitipkan produk." kembali={tautanAsal("toko", bacaAsal(dari), "akun")} kembaliHpSaja={!bacaAsal(dari)} />
      {tersimpan && <PesanSekali hapus={["tersimpan"]}>Profil toko tersimpan.</PesanSekali>}

      <section aria-labelledby="judul-identitas" className="grid gap-2">
        <h2 id="judul-identitas" className="text-lg font-bold">Lokasi, identitas, dan komisi</h2>
        <div className="rounded-2xl bg-white">
          <FormProfilToko edit adaLokasi={profil.adaLokasi} titikAwal={profil.titik} awal={{
            nama: profil.nama, jenis: profil.jenis, alamat: profil.alamat, keteranganLokasi: profil.keteranganLokasi,
            kelurahan: profil.kelurahan, kota: profil.kota, kategori: profil.kategori.join(","), komisi: profil.komisi,
            kapasitasRak: profil.kapasitasRak,
          }} />
        </div>
      </section>

      <section aria-labelledby="judul-operasional" className="grid gap-2">
        <h2 id="judul-operasional" className="text-lg font-bold">Penerimaan titipan</h2>
        <FormSyarat awal={{
          menerima: t?.menerima_titipan ?? true,
          hariBuka: t?.hari_buka ?? [1, 2, 3, 4, 5, 6, 7],
          tipe: t?.tipe_pengunjung ?? [],
          jamMulai: mulai ?? "08:00",
          jamTutup: tutup ?? "21:00",
        }} />
      </section>

      <GaleriToko foto={galeri} />
    </Halaman>
  );
}
