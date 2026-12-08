import { RingkasanBeranda } from "@/components/beranda/ringkasan";
import { ambilBeranda } from "@/server/beranda/queries";

export default async function Beranda() {
  const data = await ambilBeranda("toko");
  return <RingkasanBeranda data={data} peran="toko" />;
}
