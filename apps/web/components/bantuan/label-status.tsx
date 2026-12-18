import { STATUS_BANTUAN, type StatusBantuan } from "@/lib/bantuan/layanan";

export function LabelStatusBantuan({ status }: { status: StatusBantuan }) {
  const s = STATUS_BANTUAN[status];
  return <span className={`inline-flex w-fit shrink-0 items-center rounded-lg px-2 py-0.5 text-xs font-bold ${s.kelas}`}>{s.label}</span>;
}
