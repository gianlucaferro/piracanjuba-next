"use client";

import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { ExternalLink } from "lucide-react";
import { NOTAS_DE_FALECIMENTO, type NotaDeFalecimento } from "@/data/saudadesPba";

const meses = [...new Set(NOTAS_DE_FALECIMENTO.map((nota) => (nota.falecimento ?? nota.publicadoEm).slice(0, 7)))];
const formatarMes = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" });

function normalizar(texto: string) {
  return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

function termosDeBusca(busca: string) {
  return normalizar(busca).split(/\s+/).filter(Boolean);
}

function nomeCorresponde(nome: string, termos: string[]) {
  const normalizado = normalizar(nome);
  return termos.every((termo) => normalizado.includes(termo));
}

function rotuloDoLink(url: string) {
  const { hostname } = new URL(url);
  if (hostname.endsWith("instagram.com")) return "Ver no Instagram";
  if (hostname.endsWith("facebook.com")) return "Ver no Facebook";
  return "Ver a publicação original";
}

function CartaoDaNota({ nota, mostrarFoto }: { nota: NotaDeFalecimento; mostrarFoto: boolean }) {
  const [escolhaDaFoto, setEscolhaDaFoto] = useState<boolean | null>(null);
  const fotoAberta = escolhaDaFoto ?? mostrarFoto;
  const instagram = `https://www.instagram.com/p/${nota.publicacao}/`;
  const origem = nota.fonte?.url ?? instagram;
  const id = `nota-${nota.publicacao}`;
  const mensagem = `${nota.nome} | Saudades PBA\nhttps://piracanjuba.ai/saudades-pba#${id}`;
  const data = nota.falecimento ?? nota.publicadoEm;

  return (
    <li id={id} className="min-w-0 scroll-mt-20">
      <article className="overflow-hidden rounded-xl border bg-card">
        <header className="space-y-2 p-4 sm:p-5">
          <h2 className="font-serif text-2xl leading-tight">{nota.nome}</h2>
          <p className="text-sm">{nota.falecimento ? "Falecimento em " : "Nota publicada em "}
            <time dateTime={data}>{data}</time>
          </p>
        </header>
        {nota.incorporavel !== false && (
          <>
            <button type="button" aria-expanded={fotoAberta}
              aria-label={`${fotoAberta ? "Ocultar" : "Ver"} foto de ${nota.nome}`}
              onClick={() => setEscolhaDaFoto(!fotoAberta)}
              className="mx-4 mb-2 cursor-pointer text-sm font-medium underline underline-offset-4 sm:mx-5">
              {fotoAberta ? "Ocultar foto" : "Ver foto da nota"}
            </button>
            {fotoAberta && (
              <div className="relative bg-white pb-[calc(135%+210px)]">
                <iframe title={`Nota original com a foto de ${nota.nome}`} src={`${instagram}embed/`}
                  loading="lazy" referrerPolicy="strict-origin-when-cross-origin" className="absolute inset-0 h-full w-full border-0" />
              </div>
            )}
          </>
        )}
        <div className="space-y-3 px-4 pb-4 sm:px-5 sm:pb-5">
          {(nota.velorio || nota.sepultamento) && (
            <dl className="space-y-3 pt-3 text-sm leading-relaxed">
              {nota.velorio && <div><dt className="font-semibold">Velório</dt><dd>{nota.velorio}</dd></div>}
              {nota.sepultamento && <div><dt className="font-semibold">Sepultamento</dt><dd>{nota.sepultamento}</dd></div>}
            </dl>
          )}
          <p className="border-t pt-3 text-sm text-muted-foreground">
            {nota.funeraria ? `Nota da ${nota.funeraria}.` : `Fonte: ${nota.fonte?.nome}.`}{" "}
            <a href={origem} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-foreground underline underline-offset-4">
              {rotuloDoLink(origem)} <ExternalLink size={12} aria-hidden="true" />
            </a>
          </p>
          <a href={`https://wa.me/?text=${encodeURIComponent(mensagem)}`}
            aria-label={`Compartilhar a nota de ${nota.nome} no WhatsApp`}
            className="inline-flex text-sm font-medium underline underline-offset-4">
            Compartilhar no WhatsApp
          </a>
        </div>
      </article>
    </li>
  );
}

export default function ArquivoDeNotas() {
  const [busca, setBusca] = useState("");
  const [mes, setMes] = useState("");
  useEffect(() => {
    function revelarNota() {
      const id = window.location.hash.slice(1);
      if (document.getElementById(id)) return;
      const alvo = NOTAS_DE_FALECIMENTO.find((nota) => `nota-${nota.publicacao}` === id);
      if (!alvo) return;

      const data = alvo.falecimento ?? alvo.publicadoEm;
      flushSync(() => {
        setBusca((atual) => nomeCorresponde(alvo.nome, termosDeBusca(atual)) ? atual : "");
        setMes((atual) => data.startsWith(atual) ? atual : "");
      });
      document.getElementById(id)?.scrollIntoView();
    }

    window.addEventListener("hashchange", revelarNota);
    return () => window.removeEventListener("hashchange", revelarNota);
  }, []);

  const termos = termosDeBusca(busca);
  const resultado = NOTAS_DE_FALECIMENTO.filter((nota) => {
    const data = nota.falecimento ?? nota.publicadoEm;
    return data.startsWith(mes) && nomeCorresponde(nota.nome, termos);
  });

  return (
    <>
      <div role="search" aria-label="Buscar notas de falecimento" className="mb-5 grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto]">
        <label className="flex min-w-0 flex-1 flex-col gap-1.5 text-sm font-medium">
          Buscar por nome
          <input type="search" value={busca} onChange={(event) => setBusca(event.target.value)}
            className="min-h-11 w-full min-w-0 rounded-lg border bg-background px-3 text-base" />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Mês
          <select value={mes} onChange={(event) => setMes(event.target.value)}
            className="min-h-11 rounded-lg border bg-background px-3 text-base">
            <option value="">Todos os meses</option>
            {meses.map((anoMes) => <option key={anoMes} value={anoMes}>
              {formatarMes.format(new Date(`${anoMes}-01T12:00:00Z`))}
            </option>)}
          </select>
        </label>
      </div>
      <p role="status" className="mb-4 text-sm text-muted-foreground">
        {resultado.length === 0 ? "Nenhuma nota encontrada." : `${resultado.length} ${resultado.length === 1 ? "nota" : "notas"}`}
      </p>
      <ol aria-label="Notas de falecimento" className="grid items-start gap-6 md:grid-cols-2 lg:grid-cols-3">
        {resultado.map((nota, i) => <CartaoDaNota key={nota.publicacao} nota={nota} mostrarFoto={i < 6} />)}
      </ol>
    </>
  );
}
