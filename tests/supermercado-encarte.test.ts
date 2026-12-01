import assert from "node:assert/strict";
import test from "node:test";
import { encarteVigente } from "../src/app/supermercado/encarte.ts";

test("o encarte abre e expira à meia-noite de Brasília", () => {
  assert.equal(encarteVigente(new Date("2026-11-30T02:59:59.999Z")), null);
  assert.equal(encarteVigente(new Date("2026-11-30T03:00:00.000Z"))?.nome, "Super Ofertas");
  assert.equal(encarteVigente(new Date("2026-12-04T02:59:59.999Z"))?.nome, "Super Ofertas");
  assert.equal(encarteVigente(new Date("2026-12-04T03:00:00.000Z")), null);
});
