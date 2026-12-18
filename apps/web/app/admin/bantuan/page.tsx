import Link from "next/link";
import { LabelStatusBantuan } from "@/components/bantuan/label-status";
import { LABEL_TOPIK_BANTUAN, STATUS_BANTUAN, adalahStatus } from "@/lib/bantuan/layanan";
import { daftarPercakapan } from "@/server/bantuan/queries";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Chat CS · Panel admin · TitipJual" };

const WAKTU = new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

// Kotak masuk CS: satu baris per percakapan. Yang menunggu CS tampil paling atas.
export default async function AdminBantuan({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const sp = await searchParams;
  const status = adalahStatus(sp.status) ? sp.status : undefined;
  const daftar = await daftarPercakapan(status);
  const tab: Array<[string, string]> = [["", "Semua"], ...Object.entries(STATUS_BANTUAN).map(([k, v]) => [k, v.label] as [string, string])];
  return (
    <>
      <header>
        <h1 className="text-2xl font-bold">Chat bantuan</h1>
        <p className="text-sm text-redup">Pertanyaan pengguna per topik. Balas, lalu tandai selesai bila masalahnya beres.</p>
      </header>
      <nav aria-label="Saring status" className="flex gap-1 overflow-x-auto">
        {tab.map(([k, nama]) => (
          <Link key={k} href={k ? `/admin/bantuan?status=${k}` : "/admin/bantuan"} aria-current={(status ?? "") === k ? "page" : undefined}
            className={`inline-flex min-h-10 shrink-0 items-center border-b-2 px-3 text-sm ${(status ?? "") === k ? "border-aksen font-bold" : "border-transparent text-redup"}`}>
            {nama}
          </Link>
        ))}
      </nav>
      {daftar.length === 0 ? (
        <p className="rounded-2xl bg-white p-6 text-center text-sm text-redup">Belum ada pertanyaan.</p>
      ) : (
        <ul className="divide-y divide-garis rounded-2xl bg-white">
          {daftar.map((p) => (
            <li key={p.id}>
              <Link href={`/admin/bantuan/${p.id}`} className="flex items-start gap-3 px-4 py-3 hover:bg-krem/60">
                <div className="grid min-w-0 flex-1 gap-0.5">
                  <p className="flex items-baseline justify-between gap-3">
                    <strong className="truncate">{p.akun.usaha}</strong>
                    <span className="shrink-0 text-[12px] text-samar tabular-nums">{WAKTU.format(new Date(p.diubahPada))}</span>
                  </p>
                  <p className="flex items-center gap-2 text-[13px] text-redup">{LABEL_TOPIK_BANTUAN[p.topik]} <LabelStatusBantuan status={p.status} /></p>
                  <p className="truncate text-sm text-redup">{p.dariAdminTerakhir ? "CS: " : ""}{p.isiTerakhir}</p>
                </div>
                {p.belum > 0 && <span className="mt-1 grid min-w-6 place-items-center rounded-full bg-bahaya px-1.5 text-xs leading-6 text-white">{p.belum}</span>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
