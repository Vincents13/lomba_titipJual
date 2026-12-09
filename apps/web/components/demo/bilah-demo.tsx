import { LABEL_PERAN, adalahPeran } from "@/lib/auth/peran";
import { Ikon } from "@/components/ui/ikon";
import { gantiPeranDemo } from "@/server/demo/actions";
import { buatKlienServer } from "@/server/supabase/server";

// Bilah di bawah kepala aplikasi khusus akun demo: menandai data contoh dan menyediakan
// tombol pindah ke akun pasangan. Tidak tampil bila pasangan demo belum diatur.
export async function BilahDemo() {
  const supabase = await buatKlienServer();
  const { data: pasangan } = await supabase.rpc("akun_pasangan_demo").maybeSingle();
  if (!pasangan || !adalahPeran(pasangan.peran)) return null;

  return (
    <div className="border-b border-matahari/40 bg-matahari/15 px-4 py-2 lg:px-8">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
        <p className="text-[13px] leading-5">
          <span className="font-bold">Mode demo.</span> Data di akun ini contoh dan dikembalikan berkala.
        </p>
        <form action={gantiPeranDemo}>
          <button
            type="submit"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-white px-3 text-[13px] font-bold shadow-halus hover:shadow-sedang focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aksen"
          >
            <Ikon nama="putar" ukuran={16} />
            Lihat sebagai {LABEL_PERAN[pasangan.peran]}: {pasangan.nama}
          </button>
        </form>
      </div>
    </div>
  );
}
