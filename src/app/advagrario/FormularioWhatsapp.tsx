"use client";

import type { FormEvent } from "react";
import { ArrowUpRight } from "lucide-react";
import { linkWhatsapp } from "@/lib/whatsapp";
import s from "./pagina.module.css";

export default function FormularioWhatsapp({ telefone }: { telefone: string }) {
  function abrirConversa(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const dados = new FormData(event.currentTarget);
    const nome = String(dados.get("nome") ?? "").trim();
    const assunto = String(dados.get("text") ?? "").trim();
    const mensagem = `Olá, Dra. Anny! Meu nome é ${nome}. ${assunto}`;
    window.location.assign(linkWhatsapp(telefone, mensagem));
  }

  return (
    <form className={s.formulario} action={linkWhatsapp(telefone)} method="get" onSubmit={abrirConversa}>
      <label htmlFor="anny-nome">Seu nome</label>
      <input id="anny-nome" name="nome" autoComplete="name" maxLength={100} required />
      <label htmlFor="anny-mensagem">Sobre o que gostaria de conversar?</label>
      <textarea id="anny-mensagem" name="text" rows={4} maxLength={1500} required />
      <button className={s.botao} type="submit">
        Continuar no WhatsApp
        <span aria-hidden="true"><ArrowUpRight size={18} /></span>
      </button>
    </form>
  );
}
