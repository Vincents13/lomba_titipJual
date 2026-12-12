import { Kartu } from "@/components/ui/kartu";
import { gabung } from "@/components/ui/gaya";
import { Ikon } from "@/components/ui/ikon";

const PAPAN = 3;
const KOTAK_PER_PAPAN = 10;
const KAPASITAS = PAPAN * KOTAK_PER_PAPAN;

type Jenis = "sisa" | "retur" | "ditarik" | "terjual" | "kosong" | "hiasan";

// Bentuk dan warna kotak sama dengan IlustrasiRak (components/ui/ilustrasi-rak.tsx).
const DASAR = "relative grid aspect-[3/4] place-items-center rounded-[4px_4px_2px_2px] border-[1.5px]";
const GAYA: Record<Jenis, string> = {
  sisa: "border-tinta bg-matahari",
  retur: "border-garis bg-garis text-redup",
  ditarik: "border-garis bg-garis",
  terjual: "border-dashed border-teal-600/50",
  kosong: "border-transparent",
  // Mode ringkas: tempat kosong di papan, hanya hiasan.
  hiasan: "border-dashed border-garis",
};

function Kotak({ jenis, className }: { jenis: Jenis; className?: string }) {
  return (
    <span className={gabung(DASAR, GAYA[jenis], className)}>
      {jenis === "retur" && <Ikon nama="silang" ukuran={12} strokeWidth={2.5} />}
    </span>
  );
}

// Mode ringkas (halaman Titipan di rak toko): hanya barang di rak. Kotak berisi = sisa (bila
// lebih dari 30, satu kotak mewakili beberapa barang), sisa tempat di papan bergaris putus-putus
// sebagai hiasan, tanpa Kartu dan legenda. Angka pasti ada di aria-label dan di kartu pemakai.
function RakRingkas({ satuan, sisa }: { satuan: string; sisa: number }) {
  const per = sisa > KAPASITAS ? Math.ceil(sisa / KAPASITAS) : 1;
  const isi = Math.ceil(sisa / per);
  return (
    <div role="img" aria-label={`${sisa} ${satuan} di rak`} className="grid gap-2 rounded-xl bg-krem p-3">
      {Array.from({ length: PAPAN }, (_, papan) => (
        <div key={papan}>
          <div className="grid grid-cols-10 gap-1">
            {Array.from({ length: KOTAK_PER_PAPAN }, (_, i) => (
              <Kotak key={i} jenis={papan * KOTAK_PER_PAPAN + i < isi ? "sisa" : "hiasan"} />
            ))}
          </div>
          <div className="mt-1 h-1.5 rounded-sm bg-kayu" />
        </div>
      ))}
    </div>
  );
}

// Rak hitung sisa satu produk: 3 papan × 10 kotak, diisi urut sisa, retur, ditarik, terjual.
// Bila dititip lebih dari 30, satu kotak mewakili beberapa barang; angka pasti ada di legenda.
// `ringkas`: lihat RakRingkas; dititip, retur, dan ditarik diabaikan.
export function RakHitung({
  nama,
  satuan,
  dititip,
  sisa,
  retur,
  ditarik,
  ringkas = false,
}: {
  nama: string;
  satuan: string;
  dititip: number;
  sisa: number;
  retur: number;
  ditarik: number;
  ringkas?: boolean;
}) {
  if (ringkas) return <RakRingkas satuan={satuan} sisa={sisa} />;

  const terjual = Math.max(0, dititip - sisa - retur - ditarik);
  const per = dititip > KAPASITAS ? Math.ceil(dititip / KAPASITAS) : 1;
  const total = Math.ceil(dititip / per);
  // Batas kumulatif agar jumlah kotak tiap jenis tidak melebihi kotak yang tersedia.
  const batasSisa = Math.round(sisa / per);
  const batasRetur = Math.round((sisa + retur) / per);
  const batasDitarik = Math.round((sisa + retur + ditarik) / per);

  function jenisKotak(i: number): Jenis {
    if (i >= total) return "kosong";
    if (i < batasSisa) return "sisa";
    if (i < batasRetur) return "retur";
    if (i < batasDitarik) return "ditarik";
    return "terjual";
  }

  const legenda: Array<{ jenis: Jenis; teks: string }> = [
    { jenis: "sisa", teks: `Sisa ${sisa}` },
    { jenis: "retur", teks: `Retur ${retur}` },
    ...(ditarik > 0 ? [{ jenis: "ditarik" as const, teks: `Ditarik ${ditarik}` }] : []),
    { jenis: "terjual", teks: `Terjual ${terjual}` },
  ];

  return (
    <Kartu className="grid gap-3 lg:p-5">
      <div
        role="img"
        aria-label={`Rak ${nama}: sisa ${sisa}, retur ${retur}, ditarik ${ditarik}, terjual ${terjual} dari ${dititip} ${satuan}.`}
        className="grid gap-2.5 rounded-xl bg-krem p-3"
      >
        {Array.from({ length: PAPAN }, (_, papan) => (
          <div key={papan}>
            <div className="grid grid-cols-10 gap-1">
              {Array.from({ length: KOTAK_PER_PAPAN }, (_, i) => (
                <Kotak key={i} jenis={jenisKotak(papan * KOTAK_PER_PAPAN + i)} />
              ))}
            </div>
            <div className="mt-1 h-1.5 rounded-sm bg-kayu" />
          </div>
        ))}
      </div>

      <ul className="flex flex-wrap gap-x-4 gap-y-2 text-[13px] font-medium" aria-hidden="true">
        {legenda.map((l) => (
          <li key={l.jenis} className="flex items-center gap-1.5">
            <Kotak jenis={l.jenis} className="w-3.5" />
            <span className="tabular-nums">{l.teks}</span>
          </li>
        ))}
      </ul>

      {per > 1 && (
        <p className="text-[13px] text-redup">
          1 kotak ≈ {per} {satuan}
        </p>
      )}
    </Kartu>
  );
}
