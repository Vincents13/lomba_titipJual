import type { HTMLAttributes } from "react";
import { gabung } from "./gaya";

export function Kartu({ className, ...sisa }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={gabung("min-w-0 rounded-2xl bg-white p-4 shadow-halus", className)}
      {...sisa}
    />
  );
}
