import Link from "next/link";
import { notFound } from "next/navigation";
import { LabelStatusBantuan } from "@/components/bantuan/label-status";
import { RuangChat } from "@/components/bantuan/ruang-chat";
import { kelasTombol } from "@/components/ui/gaya";
import { LABEL_TOPIK_BANTUAN } from "@/lib/bantuan/layanan";
import { balasPesanBantuan, selesaikanPercakapan } from "@/server/bantuan/actions";
import { bukaPercakapan } from "@/server/bantuan/queries";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Percakapan CS · Panel admin · TitipJual" };

export default async function AdminPercakapan({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = await bukaPercakapan(id, "admin");
  if (!c) notFound();
  const selesai = c.status === "selesai";
  return (
    <>
      <Link href="/admin/bantuan" className="inline-flex min-h-11 w-fit items-center text-sm font-semibold text-aksen-tua">← Semua chat</Link>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{c.akun?.usaha}</h1>
          <p className="text-sm text-redup">
            {c.akun?.nama}{c.akun?.peran ? ` · ${c.akun.peran === "umkm" ? "UMKM" : "Toko"}` : ""} · {LABEL_TOPIK_BANTUAN[c.topik]}
          </p>
        </div>
        <LabelStatusBantuan status={c.status} />
      </header>
      <RuangChat pesan={c.pesan} aksi={balasPesanBantuan} sisi="admin" tersembunyi={{ percakapanId: c.id }}
        kosong="Belum ada pesan." tertutup={selesai ? "Percakapan sudah selesai." : undefined} />
      {!selesai && (
        <form action={selesaikanPercakapan}>
          <input type="hidden" name="percakapanId" value={c.id} />
          <button type="submit" className={kelasTombol("garis", false, "min-h-11 px-4 text-sm")}>Tandai selesai</button>
        </form>
      )}
    </>
  );
}
