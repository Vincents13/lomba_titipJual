import Link from "next/link";
import { Kartu } from "@/components/ui/kartu";
import { Ikon } from "@/components/ui/ikon";
import { definisiPengaturan } from "@/lib/admin/pengaturan";
import { tanggalJam } from "@/lib/format/tanggal";
import { antreanAdmin, ringkasanAdmin } from "@/server/admin/queries";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Ringkasan · Panel admin · TitipJual" };

export default async function RingkasanAdmin() {
  const [antrean, ringkasan] = await Promise.all([antreanAdmin(), ringkasanAdmin()]);

  const antreanKartu = [
    { href: "/admin/verifikasi", judul: "Verifikasi menunggu", jumlah: antrean.verifikasi, ikon: "lencana" as const },
    { href: "/admin/laporan", judul: "Laporan baru", jumlah: antrean.laporan, ikon: "peringatan" as const },
  ];

  return (
    <>
      <h1 className="text-2xl font-bold">Ringkasan</h1>

      <div className="grid grid-cols-2 gap-3">
        {antreanKartu.map((k) => (
          <Link key={k.href} href={k.href}>
            <Kartu className="grid gap-1 hover:ring-2 hover:ring-aksen/30">
              <Ikon nama={k.ikon} className={k.jumlah ? "text-bahaya" : "text-redup"} />
              <span className="text-3xl font-bold">{k.jumlah}</span>
              <span className="text-sm text-redup">{k.judul}</span>
            </Kartu>
          </Link>
        ))}
        {(
          [
            ["UMKM", ringkasan.umkm],
            ["Toko", ringkasan.toko],
          ] as const
        ).map(([nama, h]) => (
          <Kartu key={nama} className="grid gap-1">
            <span className="text-sm text-redup">{nama}</span>
            <span className="text-3xl font-bold">{h.total}</span>
            <span className="text-sm text-redup">{h.terverifikasi} terverifikasi</span>
          </Kartu>
        ))}
      </div>

      <Kartu>
        <h2 className="mb-2 font-bold">Tindakan admin terakhir</h2>
        {ringkasan.log.length === 0 ? (
          <p className="text-sm text-redup">Belum ada tindakan.</p>
        ) : (
          <ul className="divide-y divide-garis text-sm">
            {ringkasan.log.map((l) => (
              <li key={l.id} className="grid gap-0.5 py-2">
                <span>
                  <b>{l.admin}</b> {l.kalimat}{" "}
                  <b>
                    {l.jenisSasaran === "pengaturan"
                      ? (definisiPengaturan(l.sasaran)?.judul ?? l.sasaran)
                      : l.sasaran}
                  </b>
                </span>
                <span className="text-xs text-redup">{tanggalJam(l.waktu)}</span>
              </li>
            ))}
          </ul>
        )}
      </Kartu>
    </>
  );
}
