import Link from "next/link";
import { Ikon } from "@/components/ui/ikon";
import { wajibPeran } from "@/server/auth/sesi";
import { RingkasanBeranda } from "@/components/beranda/ringkasan";
import { ambilBeranda } from "@/server/beranda/queries";
// Penanda beranda toko. Isi beranda (agenda, peringatan) dikerjakan fitur Beranda.
export default async function BerandaToko() {
  const pengguna = await wajibPeran("toko");
  const data = await ambilBeranda("toko");
  return <RingkasanBeranda data={data} peran="toko" />;
}

