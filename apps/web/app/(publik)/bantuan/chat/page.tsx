import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { KerangkaPublik } from "@/components/alur/jelajah";
import { ChatBaru } from "@/components/bantuan/chat-baru";
import { KepalaChat } from "@/components/bantuan/kepala-chat";
import { LABEL_TOPIK_BANTUAN, dalamJamLayanan } from "@/lib/bantuan/layanan";
import { ambilPengguna } from "@/server/auth/sesi";
import { pertanyaanSaya } from "@/server/bantuan/queries";

export const metadata: Metadata = { title: "Chat CS · TitipJual" };

// Chat CS langsung terbuka sebagai ruang chat. Pertanyaan yang masih berjalan ditampilkan di atas
// supaya pengguna bisa melanjutkannya alih-alih membuka pertanyaan baru.
export default async function ChatCs({ searchParams }: { searchParams: Promise<{ topik?: string }> }) {
  const pengguna = await ambilPengguna();
  if (!pengguna) redirect(`/masuk?lanjut=${encodeURIComponent("/bantuan/chat")}`);
  const sp = await searchParams;
  const semua = await pertanyaanSaya();
  const berjalan = semua.filter((c) => c.status !== "selesai");
  const buka = dalamJamLayanan(new Date());

  return (
    <KerangkaPublik pengguna={pengguna}>
      <div className="mx-auto grid w-full max-w-2xl gap-3">
        <KepalaChat kembali={{ href: "/bantuan", label: "Pusat bantuan" }} buka={buka}
          kanan={semua.length > 0 ? (
            <Link href="/bantuan/chat/riwayat" className="inline-flex min-h-11 items-center rounded-xl border border-garis-isian/60 px-3 text-sm font-semibold">
              Pertanyaanku{berjalan.length > 0 ? ` (${berjalan.length})` : ""}
            </Link>
          ) : undefined} />

        {berjalan.length > 0 && (
          <section aria-label="Pertanyaan yang masih berjalan" className="grid gap-1 rounded-2xl bg-info-latar p-3 text-sm">
            <p className="font-semibold">Lanjutkan pertanyaan yang masih berjalan:</p>
            <ul className="grid gap-1">
              {berjalan.slice(0, 3).map((c) => (
                <li key={c.id}>
                  <Link href={`/bantuan/chat/${c.id}`} className="flex min-h-11 items-center justify-between gap-3 rounded-xl bg-white px-3">
                    <span className="truncate"><strong>{LABEL_TOPIK_BANTUAN[c.topik]}</strong> · {c.isiTerakhir}</span>
                    {c.belum > 0 && <span className="shrink-0 rounded-full bg-bahaya px-1.5 text-[11px] leading-5 font-bold text-white">{c.belum} baru</span>}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <ChatBaru nama={pengguna.nama} topikAwal={sp.topik} buka={buka} />
      </div>
    </KerangkaPublik>
  );
}
