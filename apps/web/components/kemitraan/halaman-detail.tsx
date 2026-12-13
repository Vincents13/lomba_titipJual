import Link from "next/link";
import { Ikon } from "@/components/ui/ikon";
import { kelasTombol } from "@/components/ui/gaya";
import { Pesan } from "@/components/ui/pesan";
import type { Peran } from "@/lib/auth/peran";
import { tanggalPendek } from "@/lib/format/tanggal";
import { labelStatusKemitraan, tahapKemitraan } from "@/lib/kemitraan/format";
import { LABEL_JENIS_TOKO, type JenisToko } from "@/lib/profil/pilihan";
import type { DetailKemitraan } from "@/server/kemitraan/queries";
import { Lencana, type NadaLencana } from "./lencana";
import { IsiVersi, KartuBagian, LencanaVersi, RiwayatVersi, TautanKembali } from "./rincian-kontrak";
import { PanelChat } from "./panel-chat";
import { TanggapiUsulan, TombolAkhiri, TombolBatalkan } from "./tombol-kontrak";
import { LencanaTerverifikasi } from "@/components/ui/lencana-terverifikasi";
import { TombolLapor } from "@/components/laporan/tombol-lapor";

const NADA_STATUS: Record<DetailKemitraan["status"], NadaLencana> = {
  diajukan: "tunggu",
  aktif: "sukses",
  ditolak: "bahaya",
  berakhir: "netral",
};

// Halaman detail kemitraan untuk kedua peran. Tombol yang tampil bergantung pada
// giliran: pihak yang belum menyetujui usulan terbaru yang bisa menyetujui atau menolak.
export function HalamanDetailKemitraan({
  detail,
  pengguna,
  baru = false,
}: {
  detail: DetailKemitraan;
  pengguna: { id: string; peran: Peran };
  baru?: boolean;
}) {
  const sayaUmkm = pengguna.peran === "umkm";
  const dasar = sayaUmkm ? "/umkm/kemitraan" : "/toko/pengajuan";
  const namaLawan = sayaUmkm ? (detail.toko?.nama ?? "Toko") : detail.umkm.namaUsaha;
  const keteranganLawan = sayaUmkm
    ? [detail.toko ? LABEL_JENIS_TOKO[detail.toko.jenis as JenisToko] : null, detail.toko?.kelurahan, detail.toko?.kota]
        .filter(Boolean)
        .join(" · ")
    : [detail.umkm.kelurahan, detail.umkm.kota].filter(Boolean).join(", ");

  const { berlaku, menunggu } = detail;
  // Usulan dibandingkan dengan versi yang berlaku; selama masih pengajuan (belum ada yang
  // berlaku), dengan versi sebelumnya agar usulan balasan terlihat bedanya.
  const pembanding =
    berlaku ?? (menunggu ? (detail.versi.find((v) => v.versi === menunggu.versi - 1) ?? null) : null);
  const tahap = tahapKemitraan(detail.status, menunggu?.diusulkanOleh ?? null, pengguna.id);
  const pernahAktif = detail.versi.some((v) => v.status === "disetujui");
  const ditolakTerakhir = [...detail.versi].reverse().find((v) => v.status === "ditolak");
  const namaPengusul = (id: string) => (id === pengguna.id ? "olehmu" : `oleh ${namaLawan}`);
  const bisaUsul = detail.status === "diajukan" || detail.status === "aktif";
  const lawanTerverifikasi = sayaUmkm ? !!detail.toko?.terverifikasi : detail.umkm.terverifikasi;
  const lawanId = sayaUmkm ? detail.tokoId : detail.umkmId;

  return (
    <main className="mx-auto grid max-w-3xl grid-cols-1 gap-4 px-4 pt-3 pb-8 lg:px-8 lg:pt-6">
      <TautanKembali href={dasar}>{sayaUmkm ? "Semua kemitraan" : "Semua pengajuan"}</TautanKembali>

      <header className="grid gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl leading-8 font-bold tracking-[-0.3px]">{namaLawan}</h1>
          <Lencana nada={NADA_STATUS[detail.status]}>{labelStatusKemitraan(detail.status, pernahAktif)}</Lencana>
          {lawanTerverifikasi && <LencanaTerverifikasi />}
        </div>
        <p className="text-sm text-redup">
          {keteranganLawan}
          {keteranganLawan && " · "}diajukan {tanggalPendek(detail.dibuatPada)}
        </p>
      </header>

      {baru && <Pesan jenis="sukses">Pengajuan terkirim. Toko akan mendapat notifikasi.</Pesan>}

      {tahap === "perlu_tindakan" && menunggu && (
        <Pesan jenis="info">
          {namaLawan} {detail.status === "diajukan" && sayaUmkm ? "mengusulkan perubahan" : "mengusulkan"} kontrak versi{" "}
          {menunggu.versi}. Periksa isinya, lalu setujui atau tolak.
          {berlaku && ` Sampai disetujui, versi ${berlaku.versi} tetap berlaku.`}
        </Pesan>
      )}
      {tahap === "menunggu_pihak_lain" && menunggu && (
        <Pesan jenis="info">
          Menunggu jawaban {namaLawan} untuk versi {menunggu.versi}.
          {berlaku && ` Sampai disetujui, versi ${berlaku.versi} tetap berlaku.`}
        </Pesan>
      )}
      {detail.status === "ditolak" && (
        <Pesan jenis="galat">
          Pengajuan ditolak {sayaUmkm ? "toko" : "olehmu"}.
          {ditolakTerakhir?.alasanTolak && ` Alasan: “${ditolakTerakhir.alasanTolak}”`}
        </Pesan>
      )}
      {detail.status === "berakhir" && (
        <Pesan jenis="info">
          {pernahAktif
            ? `Kemitraan berakhir${detail.diakhiriPada ? ` pada ${tanggalPendek(detail.diakhiriPada)}` : ""}. Riwayat tetap tersimpan.`
            : "Pengajuan dibatalkan sebelum disetujui."}
        </Pesan>
      )}

      {menunggu && (
        <KartuBagian
          judul={`Usulan versi ${menunggu.versi}`}
          tambahan={<LencanaVersi status={menunggu.status} selesai={tahap === "selesai"} />}
          className={tahap === "selesai" ? undefined : "ring-2 ring-tunggu-latar"}
        >
          <p className="-mt-1 mb-3 text-[13px] text-redup">
            Diusulkan {namaPengusul(menunggu.diusulkanOleh)} · {tanggalPendek(menunggu.dibuatPada)}
          </p>
          <IsiVersi versi={menunggu} pembanding={pembanding} kategoriDiterima={detail.toko?.kategoriDiterima} />
        </KartuBagian>
      )}

      {berlaku && (
        <KartuBagian
          judul={`${tahap === "selesai" ? "Kontrak terakhir" : "Kontrak berlaku"} · versi ${berlaku.versi}`}
          tambahan={tahap === "selesai" ? <Lencana nada="netral">Selesai</Lencana> : <LencanaVersi status="disetujui" berlaku />}
        >
          <p className="-mt-1 mb-3 text-[13px] text-redup">
            Disetujui kedua pihak{berlaku.berlakuSejak && ` sejak ${tanggalPendek(berlaku.berlakuSejak)}`}.
            {tahap === "selesai" ? " Tersimpan sebagai riwayat." : " Pengantaran baru mengunci harga dari versi ini."}
          </p>
          <IsiVersi versi={berlaku} kategoriDiterima={detail.toko?.kategoriDiterima} />
        </KartuBagian>
      )}

      {!menunggu && !berlaku && detail.versi.at(-1) && (
        <KartuBagian judul={`Isi pengajuan · versi ${detail.versi.at(-1)!.versi}`}>
          <IsiVersi versi={detail.versi.at(-1)!} kategoriDiterima={detail.toko?.kategoriDiterima} />
        </KartuBagian>
      )}

      {bisaUsul && (
        <section className="sticky di-atas-nav z-20 -mx-4 grid gap-2 border-t border-garis bg-white px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:static lg:mx-0 lg:rounded-2xl lg:border-0 lg:p-4 lg:shadow-halus">
          {tahap === "perlu_tindakan" && menunggu && (
            <TanggapiUsulan
              kemitraanId={detail.id}
              kontrakId={menunggu.id}
              versi={menunggu.versi}
              labelTolak={
                detail.status !== "diajukan" ? "Tolak usulan" : sayaUmkm ? "Tolak dan batalkan pengajuan" : "Tolak pengajuan"
              }
              keteranganTolak={
                // PRD: UMKM yang menolak usulan balasan toko sebelum kemitraan aktif ikut membatalkan pengajuannya.
                detail.status === "diajukan" && sayaUmkm
                  ? "Menolak usulan toko juga membatalkan pengajuan ini. Kamu tetap bisa mengajukan ulang nanti."
                  : undefined
              }
            />
          )}
          <div className="grid gap-1 lg:flex lg:flex-wrap lg:items-center lg:justify-between">
            <Link href={`${dasar}/${detail.id}/ubah`} className={kelasTombol(tahap === "perlu_tindakan" ? "teks" : "garis", true, "lg:w-auto")}>
              <Ikon nama="pensil" />
              {tahap === "perlu_tindakan"
                ? "Usulkan perubahan lain"
                : tahap === "menunggu_pihak_lain"
                  ? "Ubah usulan"
                  : "Usulkan perubahan kontrak"}
            </Link>
            {sayaUmkm && detail.status === "diajukan" && tahap !== "perlu_tindakan" && <TombolBatalkan kemitraanId={detail.id} />}
            {detail.status === "aktif" && !menunggu && <TombolAkhiri kemitraanId={detail.id} />}
          </div>
        </section>
      )}

      <KartuBagian
        judul={
          <span className="inline-flex items-center gap-2">
            <Ikon nama="chat" ukuran={18} />
            Percakapan
          </span>
        }
      >
        <PanelChat
          kemitraanId={detail.id}
          penggunaId={pengguna.id}
          namaLawan={namaLawan}
          awal={detail.pesan}
          bisaKirim={detail.status === "diajukan" || detail.status === "aktif"}
        />
      </KartuBagian>

      <KartuBagian judul="Riwayat versi kontrak">
        <RiwayatVersi
          versi={detail.versi}
          berlakuId={tahap === "selesai" ? null : (berlaku?.id ?? null)}
          selesai={tahap === "selesai"}
          namaPengusul={(id) => (id === pengguna.id ? "olehmu" : `oleh ${namaLawan}`)}
        />
      </KartuBagian>

      {lawanId && <TombolLapor terlaporId={lawanId} nama={namaLawan} />}
    </main>
  );
}
