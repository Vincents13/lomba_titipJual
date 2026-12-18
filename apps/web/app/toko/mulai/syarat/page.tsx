import { redirect } from "next/navigation";

// Onboarding toko kini satu langkah; syarat (komisi, kategori) ada di form profil.
export default function Alihkan() {
  redirect("/toko/mulai/selesai");
}
