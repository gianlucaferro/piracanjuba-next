import assert from "node:assert/strict";
import test from "node:test";
import { ORIGENS } from "../supabase/functions/_shared/resumo-registro.ts";

// Colunas lidas no banco de produção em 2026-12-19, para o teste não depender do próprio módulo.
const BANCO: Record<string, string> = {
  camara_atos: "id tipo tipo_codigo numero descricao data_publicacao ano fonte_url documento_url centi_id updated_at resumo_ia",
  camara_despesas: "id ano mes credor descricao valor data_pagamento elemento fonte_url centi_id updated_at",
  camara_diarias: "id data beneficiario cargo destino motivo valor fonte_url centi_id updated_at",
  camara_licitacoes: "id numero ano modalidade objeto situacao data_abertura valor_estimado fonte_url centi_id updated_at documento_url",
  camara_orcamento: "ano dotacao liquidada periodo_referencia fonte fonte_url updated_at",
  despesas: "id data favorecido valor descricao secretaria_id fonte_url updated_at",
  projetos: "id tipo numero ano data ementa origem autor_vereador_id autor_texto status resumo_simples tags created_at updated_at",
};

for (const [origem, { tabela, coluna, colunas }] of Object.entries(ORIGENS)) {
  test(`resumo por IA: ${origem} só lê colunas que existem em ${tabela}`, () => {
    const existentes = (BANCO[tabela] ?? "").split(" ");
    const pedidas = [coluna, ...colunas.split(",").map((nome) => nome.trim())];
    assert.deepEqual(pedidas.filter((nome) => !existentes.includes(nome)), []);
  });
}
