"use client";

import dynamic from "next/dynamic";

/** Onde os avisos de toast() aparecem: sem isto, nenhum aparece. Carrega depois da página, para não pesar na abertura. */
const Toaster = dynamic(() => import("sonner").then((m) => m.Toaster), { ssr: false });

export default function Avisos() {
  return <Toaster position="top-center" richColors closeButton />;
}
