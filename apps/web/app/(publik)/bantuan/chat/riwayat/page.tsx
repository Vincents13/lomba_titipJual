import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { KerangkaPublik } from "@/components/alur/jelajah";
import { LabelStatusBantuan } from "@/components/bantuan/label-status";
import { kelasTombol } from "@/components/ui/gaya";
import { LABEL_TOPIK_BANTUAN, STATUS_BANTUAN, adalahStatus } from "@/lib/bantuan/layanan";
import { ambilPengguna } from "@/server/auth/sesi";
import { pertanyaanSaya } from "@/server/bantuan/queries";

export const metadata: Metadata = { title: "Pertanyaanku · TitipJual" };

const WAKTU = new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

// "Pertanyaanku": semua percakapan dengan CS, bisa disaring per status.
export default async function Pertanyaanku({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const pengguna = await ambilPengguna();
  if (!pengguna) redirect(`/masuk?lanjut=${encodeURIComponent("/bantuan/chat/riwayat")}`);
  const sp = await searchParams;
  const status = adalahStatus(sp.status) ? sp.status : undefined;
  const daftar = await pertanyaanSaya(status);
  const tab: Array<[string, string]> = [["", "Semua"], ...Object.entries(STATUS_BANTUAN).map(([k, v]) => [k, v.label] as [string, string])];

  return (
    <KerangkaPublik pengguna={pengguna}>
      <div className="mx-auto grid w-full max-w-2xl gap-3">
        <Link href="/bantuan/chat" className="inline-flex min-h-11 w-fit items-center text-sm font-semibold text-hijau-tua">← Chat CS</Link>
        <header className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold">Pertanyaanku</h1>
          <Link href="/bantuan/chat" className={kelasTombol("utama", false, "min-h-11 px-4 text-sm")}>Tanya CS</Link>
        </header>
        <nav aria-label="Saring status" className="flex gap-1 overflow-x-auto">
          {tab.map(([k, nama]) => (
            <Link key={k} href={k ? `/bantuan/chat/riwayat?status=${k}` : "/bantuan/chat/riwayat"} aria-current={(status ?? "") === k ? "page" : undefined}
              className={`inline-flex min-h-10 shrink-0 items-center border-b-2 px-3 text-sm ${(status ?? "") === k ? "border-hijau font-bold" : "border-transparent text-redup"}`}>
              {nama}
            </Link>
          ))}
        </nav>
        {daftar.length === 0 ? (
          <p className="rounded-2xl bg-white p-6 text-center text-sm text-redup">Belum ada pertanyaan{status ? " dengan status ini" : ""}.</p>
        ) : (
          <ul className="divide-y divide-garis rounded-2xl bg-white">
            {daftar.map((c) => (
              <li key={c.id}>
                <Link href={`/bantuan/chat/${c.id}`} className="grid gap-1 px-4 py-3 hover:bg-krem/60">
                  <p className="flex items-center justify-between gap-3">
                    <strong className="truncate">{LABEL_TOPIK_BANTUAN[c.topik]}</strong>
                    <LabelStatusBantuan status={c.status} />
                  </p>
                  <p className="truncate text-sm text-redup">{c.dariAdminTerakhir ? "CS: " : "Kamu: "}{c.isiTerakhir}</p>
                  <p className="flex items-center gap-2 text-[12px] text-samar tabular-nums">
                    {WAKTU.format(new Date(c.diubahPada))}
                    {c.belum > 0 && <span className="rounded-full bg-bahaya px-1.5 text-[11px] leading-5 font-bold text-white">{c.belum} balasan baru</span>}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </KerangkaPublik>
  );
}
