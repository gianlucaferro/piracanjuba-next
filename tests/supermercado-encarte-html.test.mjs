import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

const pasta = new URL("../src/app/supermercado/", import.meta.url);
const componente = new URL("OfertasDoEncarte.tsx", pasta);
const estilo = new URL("pagina.module.css", pasta);

// O node:test lê .ts diretamente. Para renderizar o componente real, somente
// o TSX passa pelo TypeScript e a importação de classes CSS recebe um objeto vazio.
const carregador = registerHooks({
  load(url, contexto, proximo) {
    if (url === estilo.href) {
      return { format: "module", source: "export default {}", shortCircuit: true };
    }
    if (url === componente.href) {
      const { outputText } = ts.transpileModule(readFileSync(componente, "utf8"), {
        fileName: "OfertasDoEncarte.tsx",
        compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
      });
      return { format: "module", source: outputText, shortCircuit: true };
    }
    return proximo(url, contexto);
  },
});
const { default: OfertasDoEncarte } = await import(componente.href);
carregador.deregister();

test("o HTML do encarte troca os preços pelo cartão permanente ao vencer em Brasília", (t) => {
  const encarte = "https://portal.qrofertas.com/supermercadofloresta/";
  const renderizar = () => renderToStaticMarkup(createElement(OfertasDoEncarte, { encarte }));
  t.mock.timers.enable({ apis: ["Date"], now: Date.parse("2026-12-04T02:59:59.999Z") });
  const vigente = renderizar();
  assert.match(vigente, />Super Ofertas<\/h3>/);
  assert.match(vigente, /R\$ 27,99 o pacote/);
  assert.match(vigente, /R\$ 6,99 o pacote/);
  assert.match(vigente, /R\$ 18,99 por kg/);
  assert.ok(vigente.includes(`href="${encarte}"`));

  t.mock.timers.tick(1);
  const expirado = renderizar();
  assert.match(expirado, />Encarte das duas lojas<\/h3>/);
  assert.match(expirado, /Setor Floresta e do Centro/);
  assert.ok(expirado.includes(`href="${encarte}"`));
  assert.doesNotMatch(expirado, /Super Ofertas|R\$|Arroz Cristal|Feijão carioca|Filé de peito|2026-12-03/);
});
