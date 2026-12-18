import type { ReactNode } from "react";
import { Ikon } from "./ikon";
import { IlustrasiRak } from "./ilustrasi-rak";
import { Logo } from "./logo";
import { gabung } from "./gaya";
import { keluar } from "@/server/auth/actions";

// Tanggal di kepala layar, misalnya "8 Desember 2026", menurut waktu Indonesia Barat.
export function tanggalHariIni(): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(new Date());
}

// Halaman masuk, daftar, dan lupa sandi.
// - HP: layar penuh putih, form satu kolom.
// - Tablet: kartu di tengah.
// - Laptop (lg): layar terbagi dua, panel krem berisi pesan dan ilustrasi di kiri, form di kanan.
export function KerangkaAuth({
  judul,
  deskripsi,
  children,
}: {
  judul: string;
  deskripsi?: ReactNode;
  children: ReactNode;
}) {
  return (
    <main className="min-h-dvh bg-white sm:bg-krem lg:grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:bg-white">
      <section className="hidden flex-col justify-between gap-10 bg-krem px-12 py-10 lg:flex xl:px-16">
        <Logo />
        <div>
          <p className="text-[13px] font-bold tracking-[0.6px] text-terra-700 uppercase">
            Untuk UMKM makanan &amp; toko lokal
          </p>
          <p className="mt-3 max-w-lg text-[40px] leading-[44px] font-extrabold tracking-[-1.2px]">
            Titip jual makanan jadi rapi, toko baru jadi dekat
          </p>
          <p className="mt-4 max-w-md text-lg leading-7 text-redup">
            Temukan toko, titipkan produk, catat kunjungan, dan rapikan setoran dalam satu alur.
          </p>
        </div>
        <div className="pb-12">
          <IlustrasiRak />
        </div>
      </section>

      <div className="flex justify-center sm:px-4 sm:py-12 lg:items-center lg:px-12 lg:py-10">
        <div className="w-full max-w-md bg-white px-5 pt-[max(2rem,env(safe-area-inset-top))] pb-[max(2.5rem,env(safe-area-inset-bottom))] sm:rounded-3xl sm:px-8 sm:pt-10 sm:shadow-angkat lg:rounded-none lg:px-0 lg:pt-0 lg:pb-0 lg:shadow-none">
          <Logo className="lg:hidden" />
          <h1 className="mt-8 text-2xl leading-[30px] font-bold tracking-[-0.3px] lg:mt-0 lg:text-[32px] lg:leading-9">
            {judul}
          </h1>
          {deskripsi && <p className="mt-1.5 text-base leading-6 text-redup">{deskripsi}</p>}
          {children}
        </div>
      </div>
    </main>
  );
}

type PropsLangkah = {
  judul: string;
  // Misalnya "Langkah 1/2". Tanpa label, bilah kemajuan tidak ditampilkan di HP.
  labelLangkah?: string;
  kemajuan?: number;
  // Panel kiri di laptop: daftar langkah dan penjelasan singkat langkah ini.
  daftarLangkah?: string[];
  langkahAktif?: number;
  keterangan?: ReactNode;
  children: ReactNode;
};

// Kerangka layar onboarding (pilih peran, profil awal, selesai), frame 02–06 prototipe.
// - HP: kepala putih (logo, tanggal, kemajuan), isi berlatar krem, tombol menempel di bawah.
// - Laptop (lg): kepala selebar layar, panel langkah di kiri, form dalam kartu putih di kanan.
export function KerangkaLangkah({
  judul,
  labelLangkah,
  kemajuan,
  daftarLangkah,
  langkahAktif = 0,
  keterangan,
  children,
}: PropsLangkah) {
  const persen = Math.round((kemajuan ?? 0) * 100);

  return (
    <div className="min-h-dvh bg-krem sm:px-4 sm:py-8 lg:p-0">
      <div className="mx-auto flex min-h-dvh w-full max-w-xl flex-col bg-krem sm:min-h-[calc(100dvh-4rem)] sm:overflow-hidden sm:rounded-3xl sm:shadow-angkat lg:min-h-dvh lg:max-w-none lg:overflow-visible lg:rounded-none lg:shadow-none">
        <header className="sticky top-0 z-10 border-b border-garis bg-white px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 lg:px-8 lg:py-4">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
            <Logo kecil />
            <div className="flex items-center gap-1">
              <span className="hidden text-[13px] font-medium text-redup sm:inline">{tanggalHariIni()}</span>
              {/* Onboarding hanya untuk pengguna yang sudah masuk; jangan sampai terkunci di tengah. */}
              <form action={keluar}>
                <button
                  type="submit"
                  className="flex min-h-11 items-center gap-1.5 rounded-xl px-2 text-[13px] font-semibold text-redup hover:bg-krem hover:text-tinta focus-visible:outline-2 focus-visible:outline-aksen"
                >
                  <Ikon nama="keluar" ukuran={18} />
                  Keluar
                </button>
              </form>
            </div>
          </div>
          {labelLangkah && (
            <div className="mt-3 lg:hidden">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-[13px] font-bold text-aksen-tua">{labelLangkah}</span>
                <span className="text-[17px] leading-6 font-bold">{judul}</span>
              </div>
              <div
                className="mt-2 h-1.5 overflow-hidden rounded-full bg-garis"
                role="progressbar"
                aria-label={labelLangkah}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={persen}
              >
                <div className="h-full rounded-full bg-aksen transition-[width]" style={{ width: `${persen}%` }} />
              </div>
            </div>
          )}
        </header>

        <div className="flex flex-1 flex-col lg:mx-auto lg:grid lg:w-full lg:max-w-6xl lg:grid-cols-[300px_minmax(0,1fr)] lg:items-start lg:gap-12 lg:px-8 lg:py-10">
          <aside className="hidden lg:sticky lg:top-28 lg:block">
            {labelLangkah && !daftarLangkah && <p className="text-[13px] font-bold text-aksen-tua">{labelLangkah}</p>}
            <p className="mt-1 text-2xl leading-[30px] font-bold tracking-[-0.3px]">{judul}</p>
            {keterangan && <p className="mt-2 text-base leading-6 text-redup">{keterangan}</p>}
            {daftarLangkah && daftarLangkah.length > 1 && (
              <ol className="mt-8 grid gap-3">
                {daftarLangkah.map((nama, i) => {
                  const selesai = i < langkahAktif;
                  const aktif = i === langkahAktif;
                  return (
                    <li key={nama} className="flex items-center gap-3" aria-current={aktif ? "step" : undefined}>
                      <span
                        className={gabung(
                          "flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-bold",
                          selesai && "bg-aksen text-white",
                          aktif && "border-2 border-aksen bg-white text-aksen-tua",
                          !selesai && !aktif && "border-2 border-garis bg-white text-redup",
                        )}
                      >
                        {selesai ? <Ikon nama="centang" ukuran={16} strokeWidth={3} /> : i + 1}
                      </span>
                      <span className={gabung("text-sm", aktif ? "font-bold text-tinta" : "font-medium text-redup")}>
                        {nama}
                      </span>
                    </li>
                  );
                })}
              </ol>
            )}
          </aside>

          <div className="flex flex-1 flex-col lg:max-w-3xl lg:rounded-3xl lg:bg-white lg:shadow-sedang">{children}</div>
        </div>
      </div>
    </div>
  );
}

// Isi form onboarding. Di laptop berada di dalam kartu putih.
export function IsiLangkah({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={gabung("grid flex-1 content-start gap-4 px-4 pt-5 pb-6 lg:gap-5 lg:px-8 lg:pt-8", className)}>
      {children}
    </div>
  );
}

// Tombol utama. HP: menempel di bawah layar (mudah dijangkau jempol), selebar layar.
// Laptop: di kanan bawah kartu, selebar isinya.
export function BilahAksi({ children }: { children: ReactNode }) {
  return (
    <div className="sticky bottom-0 z-10 grid gap-2 border-t border-garis bg-white px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:static lg:flex lg:flex-row-reverse lg:items-center lg:justify-start lg:gap-3 lg:rounded-b-3xl lg:px-8 lg:py-5 lg:*:w-auto lg:*:min-w-44">
      {children}
    </div>
  );
}
