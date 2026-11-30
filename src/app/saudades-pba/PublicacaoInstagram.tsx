"use client";

import { useEffect, useRef, useState } from "react";

export default function PublicacaoInstagram({ url, nome }: { url: string; nome: string }) {
  const quadro = useRef<HTMLIFrameElement>(null);
  const [altura, setAltura] = useState<number>();

  useEffect(() => {
    // O próprio embed mede a publicação quando a foto carrega ou a tela muda de tamanho.
    function ajustarAltura(evento: MessageEvent) {
      if (evento.origin !== "https://www.instagram.com" || evento.source !== quadro.current?.contentWindow) return;
      if (typeof evento.data !== "string") return;
      try {
        const aviso = JSON.parse(evento.data);
        const medida = aviso?.details?.height;
        if (aviso?.type === "MEASURE" && Number.isInteger(medida) && medida >= 160 && medida <= 2400) {
          setAltura(medida);
        }
      } catch {
        // Outros eventos do quadro não alteram a altura.
      }
    }
    window.addEventListener("message", ajustarAltura);
    return () => window.removeEventListener("message", ajustarAltura);
  }, []);

  return (
    <div className="@container bg-white">
      <iframe
        ref={quadro}
        title={`Nota original com a foto de ${nome}`}
        src={`${url}embed/`}
        loading="lazy"
        referrerPolicy="strict-origin-when-cross-origin"
        className="block h-[calc(135cqw+14rem)] w-full border-0"
        style={{ height: altura }}
      />
    </div>
  );
}
