import { TautanKembali } from "@/components/kemitraan/rincian-kontrak";
import { gabung, kelasTombol } from "@/components/ui/gaya";
import { Ikon, type NamaIkon } from "@/components/ui/ikon";
import { tanggalJam } from "@/lib/format/tanggal";
import { bukaNotifikasi, tandaiSemuaDibaca } from "@/server/notifikasi/actions";
import { daftarNotifikasi } from "@/server/notifikasi/queries";

const IKON_JENIS: Record<string, NamaIkon> = {
  pesan_baru: "chat",
  pengajuan_baru: "dokumen",
  ajakan_titip: "kirim",
  ajakan_ditolak: "silang",
  usulan_kontrak: "pensil",
  kontrak_disetujui: "centang",
  kontrak_ditolak: "silang",
  pengajuan_dibatalkan: "silang",
  jatuh_tempo: "lonceng",
  nota_terlambat: "peringatan",
  pengingat_lunas: "lonceng",
  lunas_otomatis: "centang",
  kedaluwarsa: "peringatan",
};

// Daftar notifikasi, dipakai area UMKM dan toko.
export async function HalamanNotifikasi({ beranda }: { beranda: string }) {
  const daftar = await daftarNotifikasi();
  const adaBelumDibaca = daftar.some((n) => !n.dibaca);

  return (
    <main className="mx-auto grid max-w-3xl grid-cols-1 gap-4 px-4 pt-3 pb-10 lg:px-8 lg:pt-6">
      <TautanKembali href={beranda}>Beranda</TautanKembali>
      <header className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl leading-8 font-bold tracking-[-0.3px]">Notifikasi</h1>
        {adaBelumDibaca && (
          <form action={tandaiSemuaDibaca}>
            <button type="submit" className={kelasTombol("teks", false, "min-h-11")}>
              <Ikon nama="centang" ukuran={18} />
              Tandai semua dibaca
            </button>
          </form>
        )}
      </header>

      {daftar.length === 0 ? (
        <div className="grid justify-items-center gap-2 rounded-2xl bg-white px-6 py-10 text-center shadow-halus">
          <span className="grid size-12 place-items-center rounded-2xl bg-aksen-lembut text-aksen-tua">
            <Ikon nama="lonceng" />
          </span>
          <p className="text-base font-bold">Belum ada notifikasi</p>
          <p className="max-w-sm text-sm text-redup">Pengajuan, perubahan kontrak, dan pesan baru akan muncul di sini.</p>
        </div>
      ) : (
        <ul className="grid gap-2">
          {daftar.map((n) => (
            <li key={n.id}>
              <form action={bukaNotifikasi}>
                <input type="hidden" name="id" value={n.id} />
                <button
                  type="submit"
                  className={gabung(
                    "flex w-full items-start gap-3 rounded-2xl p-4 text-left shadow-halus transition-shadow hover:shadow-sedang focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aksen",
                    n.dibaca ? "bg-white/70" : "bg-white",
                  )}
                >
                  <span
                    className={gabung(
                      "grid size-10 shrink-0 place-items-center rounded-xl",
                      n.dibaca ? "bg-krem text-redup" : "bg-aksen-lembut text-aksen-tua",
                    )}
                  >
                    <Ikon nama={IKON_JENIS[n.jenis] ?? "lonceng"} ukuran={18} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={gabung("block text-[15px] leading-5", n.dibaca ? "font-semibold text-redup" : "font-bold")}>
                      {n.judul}
                    </span>
                    {n.isi && <span className="mt-0.5 line-clamp-2 block text-[13px] leading-[18px] text-redup">{n.isi}</span>}
                    <span className="mt-1 block text-[12px] text-redup">{tanggalJam(n.dibuatPada)}</span>
                  </span>
                  {!n.dibaca && (
                    <span className="mt-1.5 size-2.5 shrink-0 rounded-full bg-aksen">
                      <span className="sr-only">Belum dibaca</span>
                    </span>
                  )}
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
