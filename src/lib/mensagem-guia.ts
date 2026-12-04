// Mensagem que o visitante leva ao WhatsApp de uma empresa do guia do Piracanjuba.ai.
//
// Decisão do operador em 2026-12-04: toda ficha do guia, contratada ou não, tem o WhatsApp
// clicável, e a mensagem traz o endereço da página da própria empresa no portal. Quem recebe
// vê de onde veio o cliente e, ao tocar no endereço, cai na própria página, onde a faixa
// "Essa empresa é sua?" leva à equipe do portal. Substitui a regra de 2026-11-26, que deixava
// o WhatsApp sem link nas fichas de quem não pagou a landing.
import { FICHAS_REBAIXADAS } from "../data/empresas-slugs.ts";

// Com o "www." o endereço vira link no WhatsApp; o www.piracanjuba.ai responde 308 para o
// domínio sem www mantendo o caminho (conferido em 2026-12-04).
const DOMINIO = "www.piracanjuba.ai";

/** Página do guia na versão mais curta: /<curta> para ficha rebaixada, o próprio caminho nas demais. */
export function caminhoCurtoDaPagina(caminho: string): string {
  const slug = /^\/zap-pba\/([a-z0-9-]+)$/.exec(caminho)?.[1];
  const rebaixada = slug ? FICHAS_REBAIXADAS.find((ficha) => ficha.slug === slug) : undefined;
  return rebaixada ? "/" + rebaixada.curta : caminho;
}

// "Olá, Adelita! ..." ou "Oi, Dra. Sheyla! ...": o nome com que a mensagem antiga da ficha já
// cumprimentava a empresa, mais curto e natural que o nome completo do cadastro. O ponto só
// entra no título "Dr."/"Dra." ou colado a uma maiúscula, como nas siglas ("J.R Radiadores").
// Ponto de fim de frase ("Olá, Dra. Sheyla. Quero marcar!") não casa, e vale o nome. O "!"
// fecha a saudação.
const SAUDACAO = /^(?:Olá|Oi), ((?:Dra?\. )?[\p{Lu}\d](?:[^!?,.]|\.(?=\p{Lu}))*)!/u;

export function saudacaoDaEmpresa(nome: string, mensagemAntiga?: string): string {
  return SAUDACAO.exec(mensagemAntiga ?? "")?.[1].trim() || nome.trim();
}

/** "Olá, Adelita! Vim pelo www.piracanjuba.ai/zap-pba/adelita-cabeleireira. Meu nome é " */
export function mensagemDoGuia(nome: string, caminho: string, mensagemAntiga?: string): string {
  return `Olá, ${saudacaoDaEmpresa(nome, mensagemAntiga)}! Vim pelo ${DOMINIO}${caminhoCurtoDaPagina(caminho)}. Meu nome é `;
}
