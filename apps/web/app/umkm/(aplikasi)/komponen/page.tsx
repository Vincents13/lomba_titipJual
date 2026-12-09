import { notFound } from "next/navigation";
import { PratinjauKomponen } from "@/components/ui/pratinjau-komponen";

export default function HalamanKomponen() {
  if (process.env.NODE_ENV !== "development") notFound();
  return <PratinjauKomponen />;
}
