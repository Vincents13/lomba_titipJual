import Link from "next/link";
import { kelasTombol } from "@/components/ui/gaya";
import { IlustrasiRak } from "@/components/ui/ilustrasi-rak";
import { Logo } from "@/components/ui/logo";

// Halaman penanda. Landing lengkap (cara kerja, simulasi untung) dikerjakan fitur Landing.
export default function Home() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-6xl flex-col px-5 py-8 lg:px-8">
      <Logo />
      <div className="grid flex-1 content-start items-center gap-12 py-10 lg:content-center lg:grid-cols-2">
        <div className="max-w-xl">
          <p className="text-[13px] font-bold tracking-[0.6px] text-terra-700 uppercase">
            TitipJual untuk UMKM makanan &amp; toko lokal
          </p>
          <h1 className="mt-3 text-[32px] leading-9 font-extrabold tracking-[-0.8px] lg:text-5xl lg:leading-[52px] lg:tracking-[-1.5px]">
            Titip jual makanan jadi rapi, toko baru jadi dekat
          </h1>
          <p className="mt-4 text-base leading-6 text-redup lg:text-lg lg:leading-7">
            Temukan toko, sepakati aturan, catat titipan, dan rapikan setoran dalam satu alur yang mudah dipahami.
          </p>
          <div className="mt-8 grid gap-3 sm:flex">
            <Link href="/daftar" className={kelasTombol("utama", true, "sm:w-auto sm:min-w-40")}>
              Daftar
            </Link>
            <Link href="/masuk" className={kelasTombol("garis", true, "sm:w-auto sm:min-w-40")}>
              Masuk
            </Link>
          </div>
        </div>
        <div className="hidden pb-12 lg:block">
          <IlustrasiRak />
        </div>
      </div>
    </main>
  );
}
