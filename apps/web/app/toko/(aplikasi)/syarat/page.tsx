import { redirect } from "next/navigation";

// Syarat titip digabung ke Profil toko (keputusan pemilik 15 Des 2026).
export default function Alihkan() {
  redirect("/toko/profil");
}
