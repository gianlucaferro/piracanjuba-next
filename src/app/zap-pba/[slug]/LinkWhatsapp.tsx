"use client";

import type { ReactNode } from "react";
import { registrarContato } from "../lista";

type Props = {
  href: string;
  /** id do cadastro em zap_establishments; sem ele, o clique não é contado. */
  cadastro?: string;
  className?: string;
  children: ReactNode;
};

// Soma o clique ao mesmo contador da lista /zap-pba (zap_establishments.click_count), para que
// o admin mostre quantos cliques no WhatsApp a empresa recebeu pelo guia. O cliente do Supabase só é baixado
// no clique, para não pesar na ficha; o WhatsApp abre em outra aba, e a ficha continua aberta
// até a contagem terminar.
function contar(cadastro: string) {
  registrarContato({ id: cadastro }, (id) =>
    import("@/lib/supabase/client").then(({ createBrowserSupabaseClient }) =>
      createBrowserSupabaseClient().rpc("increment_click_count", { establishment_id: id }),
    ),
  );
}

export default function LinkWhatsapp({ href, cadastro, className, children }: Props) {
  return (
    <a
      className={className}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={cadastro ? () => contar(cadastro) : undefined}
    >
      {children}
    </a>
  );
}
