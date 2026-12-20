"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { imagemDoPortal, linkSeguro } from "@/lib/url-segura";

type Anuncio = {
  id: string;
  nome_empresa: string;
  plano: string;
  imagem_url: string | null;
  link_destino: string | null;
  whatsapp: string | null;
};

function imagemEDestino(anuncio: Anuncio) {
  const imagem = imagemDoPortal(anuncio.imagem_url);
  const href =
    linkSeguro(anuncio.link_destino) ||
    (anuncio.whatsapp ? `https://wa.me/${anuncio.whatsapp.replace(/\D/g, "")}` : null);
  return { imagem, href };
}

async function fetchAnunciosAtivos(): Promise<Anuncio[]> {
  const supabase = createBrowserSupabaseClient();
  const { data } = await supabase
    .from("anuncios")
    .select("id, nome_empresa, plano, imagem_url, link_destino, whatsapp")
    .eq("ativo", true)
    .order("plano", { ascending: false });
  // Sem imagem nem destino não há o que mostrar: fora da lista, não toma a vaga de outro nem conta impressão.
  const anuncios = ((data || []) as Anuncio[]).filter((anuncio) => {
    const { imagem, href } = imagemEDestino(anuncio);
    return imagem || href;
  });
  // Sorteio fora da renderização, apenas ao carregar uma nova lista.
  for (let i = anuncios.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [anuncios[i], anuncios[j]] = [anuncios[j], anuncios[i]];
  }
  return anuncios;
}

function trackImpression(id: string) {
  const supabase = createBrowserSupabaseClient();
  supabase.rpc("increment_anuncio_impressao", { anuncio_id: id }).then(() => {});
}

function trackClick(id: string) {
  const supabase = createBrowserSupabaseClient();
  supabase.rpc("increment_anuncio_clique", { anuncio_id: id }).then(() => {});
}

function AnuncioCard({ anuncio }: { anuncio: Anuncio }) {
  useEffect(() => {
    trackImpression(anuncio.id);
  }, [anuncio.id]);

  const { imagem, href } = imagemEDestino(anuncio);
  const isDestaque = anuncio.plano === "destaque";
  // Banner que leva a uma página do próprio portal (por exemplo /anuncie) abre na mesma aba.
  const interno = !!href && (href.startsWith("/") || /^https:\/\/(www\.)?piracanjuba\.ai(\/|$)/.test(href));

  return (
    <a
      href={href || "#"}
      target={interno ? undefined : "_blank"}
      rel={interno ? undefined : "noopener noreferrer"}
      onClick={() => trackClick(anuncio.id)}
      className={`block rounded-xl overflow-hidden transition-all hover:shadow-md ${
        isDestaque ? "ring-1 ring-primary/20" : ""
      }`}
    >
      {imagem ? (
        <Image
          unoptimized
          src={imagem}
          alt={`Anúncio: ${anuncio.nome_empresa}`}
          className="w-full h-auto rounded-xl"
          loading="lazy"
          decoding="async"
          width={isDestaque ? 1200 : 700}
          height={isDestaque ? 300 : 180}
          sizes={isDestaque ? "(max-width: 768px) 100vw, 800px" : "(max-width: 768px) 100vw, 600px"}
        />
      ) : (
        <div className={`stat-card ${isDestaque ? "border-primary/20 bg-primary/5" : ""}`}>
          <p className="text-sm font-medium text-foreground">{anuncio.nome_empresa}</p>
          <span className="inline-block text-xs mt-1 px-2 py-0.5 rounded bg-muted text-muted-foreground">
            Patrocinado
          </span>
        </div>
      )}
    </a>
  );
}

export function AnuncioBannerDestaque() {
  const { data: anuncios } = useQuery({
    queryKey: ["anuncios-ativos"],
    queryFn: fetchAnunciosAtivos,
  });
  const destaques = useMemo(
    () => anuncios?.filter((a) => a.plano === "destaque") || [],
    [anuncios]
  );
  const total = destaques.length;
  const [index, setIndex] = useState(0);
  const [pausado, setPausado] = useState(false);

  // Intercalação automática na tela: com 2+ destaques, avança sozinho a cada 7s
  // (pausa no hover/foco de teclado abaixo). Respeita prefers-reduced-motion.
  useEffect(() => {
    if (total <= 1 || pausado) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % total), 7000);
    return () => clearInterval(t);
  }, [total, pausado]);

  if (total === 0) return null;

  const anuncio = destaques[index % total];
  const temVarios = total > 1;
  const ir = (delta: number) => setIndex((i) => (i + delta + total) % total);

  return (
    <section
      aria-label="Anúncio patrocinado"
      className="relative group"
      onMouseEnter={() => setPausado(true)}
      onMouseLeave={() => setPausado(false)}
      onFocusCapture={() => setPausado(true)}
      onBlurCapture={() => setPausado(false)}
    >
      {/* key por id: ao trocar, o card remonta e a impressão é contada de novo */}
      <AnuncioCard key={anuncio.id} anuncio={anuncio} />
      {temVarios && (
        <>
          <button
            type="button"
            aria-label="Anúncio anterior"
            onClick={() => ir(-1)}
            className="absolute left-2 top-1/2 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/20 text-white/90 backdrop-blur-sm transition hover:bg-black/45 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 md:flex md:opacity-60 md:group-hover:opacity-100"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            aria-label="Próximo anúncio"
            onClick={() => ir(1)}
            className="absolute right-2 top-1/2 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/20 text-white/90 backdrop-blur-sm transition hover:bg-black/45 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 md:flex md:opacity-60 md:group-hover:opacity-100"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </>
      )}
    </section>
  );
}

export function AnuncioBannerPadrao() {
  const { data: anuncios } = useQuery({
    queryKey: ["anuncios-ativos"],
    queryFn: fetchAnunciosAtivos,
  });
  const padroes = anuncios?.filter((a) => a.plano === "padrao") || [];
  if (padroes.length === 0) return null;
  const anuncio = padroes[0];
  return (
    <section aria-label="Anúncio patrocinado">
      <AnuncioCard anuncio={anuncio} />
    </section>
  );
}
