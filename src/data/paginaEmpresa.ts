// Termos do produto "página de empresa" (piracanjuba.ai/<slug>), decididos pelo
// operador em 2026-11-16: preço público em pagamento único, sem mensalidade,
// página no ar sem prazo. Usado no /anuncie, na home e no cadastro.
export const PRECO_PAGINA_EMPRESA = 600;
export const PRECO_PAGINA_EMPRESA_TEXTO = `R$ ${PRECO_PAGINA_EMPRESA}`;

export const CONVITE_RODAPE_EMPRESA = {
  pergunta: "Quer ter uma página exclusiva da sua empresa no Piracanjuba.ai também?",
  acao: "Quero uma página para minha empresa",
  href: "/anuncie",
} as const;

// Preço "de" riscado, pedido do operador em 2026-11-17 ("de R$ 1000 (riscado) por
// R$ 600"); ele escolheu manter o riscado depois do aviso sobre o CDC.
export const PRECO_CHEIO_PAGINA_EMPRESA = 1000;
export const PRECO_CHEIO_PAGINA_EMPRESA_TEXTO = "R$ 1.000";
export const DESCONTO_PAGINA_EMPRESA_TEXTO = `R$ ${PRECO_CHEIO_PAGINA_EMPRESA - PRECO_PAGINA_EMPRESA}`;

export const WHATSAPP_COMERCIAL = "5564992375458";

// Prazo decidido pelo operador em 2027-01-01 (antes, 4 dias). O atendimento do
// WhatsApp (SendPulse) promete o mesmo: mudar aqui pede mudar lá.
export const PRAZO_PAGINA_EMPRESA_TEXTO = "em até 48 horas após o envio do material";
export const PERMANENCIA_PAGINA_EMPRESA_TEXTO = "A página fica no ar para sempre";

// Recebedor do PIX: Ferro Labs Tecnologia LTDA (mantém o Piracanjuba.ai), chave CNPJ.
export const PIX_RECEBEDOR = {
  chave: "66034538000125",
  nome: "FERRO LABS TECNOLOGIA",
  cidade: "PIRACANJUBA",
  cnpjFormatado: "66.034.538/0001-25",
  razaoSocial: "Ferro Labs Tecnologia LTDA",
} as const;

// Cartão: link fixo da InfinitePay da Ferro Labs, decisão do operador em 2027-01-01.
// É o mesmo link do atendimento no WhatsApp: R$ 600, reutilizável e sem validade. Até
// 3 parcelas a taxa é da Ferro Labs; acima disso a InfinitePay cobra juros de quem paga.
// O link é o mesmo para todos, sem código do pedido nem volta ao site: quem liga o
// pagamento ao pedido é o comprovante enviado no WhatsApp com o código. Vazio desliga o
// cartão e deixa só o PIX.
// Substitui o link do Stripe (conta "Piracanjuba.Ai", de pessoa física), em uso desde
// 2026-11-17: produto prod_VdwK2jakAB7R0s, link plink_1UceRpIe1Ao3aSJbmPc3vj43.
export const LINK_CARTAO_PAGINA_EMPRESA: string = "https://checkout.infinitepay.io/ferro-labs/P0iHBV9LIq";
export const PARCELAS_CARTAO_TEXTO = `em até 3x de R$ ${PRECO_PAGINA_EMPRESA / 3} sem juros`;
