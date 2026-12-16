import { redirect } from "next/navigation";

// Ubah profil toko kini satu halaman di /toko/profil.
export default function Alihkan() {
  redirect("/toko/profil");
}
