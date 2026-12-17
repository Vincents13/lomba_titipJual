import Link from "next/link";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { KerangkaPublik } from "@/components/alur/jelajah";
import { LabelStatusBantuan } from "@/components/bantuan/label-status";
import { RuangChat } from "@/components/bantuan/ruang-chat";
import { kelasTombol } from "@/components/ui/gaya";
import { KepalaChat } from "@/components/bantuan/kepala-chat";
import { LABEL_TOPIK_BANTUAN, LAYANAN_CS, dalamJamLayanan } from "@/lib/bantuan/layanan";
import { ambilPengguna } from "@/server/auth/sesi";
import { kirimPesanBantuan, selesaikanPercakapan } from "@/server/bantuan/actions";
import { bukaPercakapan } from "@/server/bantuan/queries";

export const metadata: Metadata = { title: "Percakapan CS · TitipJual" };

export default async function PercakapanCs({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const pengguna = await ambilPengguna();
  if (!pengguna) redirect(`/masuk?lanjut=${encodeURIComponent(`/bantuan/chat/${id}`)}`);
  const c = await bukaPercakapan(id, "pengguna");
  if (!c) notFound();
  const selesai = c.status === "selesai";
  return (
    <KerangkaPublik pengguna={pengguna}>
      <div className="mx-auto grid w-full max-w-2xl gap-3">
        <KepalaChat kembali={{ href: "/bantuan/chat/riwayat", label: "Pertanyaanku" }} buka={dalamJamLayanan(new Date())}
          kanan={<LabelStatusBantuan status={c.status} />} />
        <p className="text-sm text-redup">Topik: <strong className="text-tinta">{LABEL_TOPIK_BANTUAN[c.topik]}</strong>. {LAYANAN_CS.target}.</p>
        <RuangChat pesan={c.pesan} aksi={kirimPesanBantuan} sisi="pengguna" tersembunyi={{ percakapanId: c.id }}
          kosong="Belum ada pesan."
          tertutup={selesai ? "Percakapan ini sudah selesai. Mulai pertanyaan baru bila masih perlu bantuan." : undefined} />
        {selesai ? (
          <Link href="/bantuan/chat" className={kelasTombol("garis", true)}>Tanya CS lagi</Link>
        ) : (
          <form action={selesaikanPercakapan}>
            <input type="hidden" name="percakapanId" value={c.id} />
            <button type="submit" className={kelasTombol("teks", false, "text-sm")}>Masalahku sudah selesai</button>
          </form>
        )}
      </div>
    </KerangkaPublik>
  );
}
