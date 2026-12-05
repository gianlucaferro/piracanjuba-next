import assert from "node:assert/strict";
import test from "node:test";
import vm from "node:vm";
import { GA_MEASUREMENT_ID, hostDeProducao, scriptGoogleAnalytics } from "../src/lib/analytics.ts";

type Contexto = {
  location: { hostname: string };
  document: { createElement: () => Record<string, unknown>; head: { appendChild: (el: Record<string, unknown>) => void } };
  window?: Contexto;
  dataLayer?: ArrayLike<unknown>[];
  gtag?: unknown;
};

/** Roda o script inline num contexto isolado, com o hostname dado, e devolve o que ele fez. */
function rodarScript(hostname: string) {
  const anexados: Record<string, unknown>[] = [];
  const contexto: Contexto = {
    location: { hostname },
    document: { createElement: () => ({}), head: { appendChild: (el) => { anexados.push(el); } } },
  };
  contexto.window = contexto;
  vm.runInNewContext(scriptGoogleAnalytics(), contexto);
  return { anexados, contexto };
}

test("só piracanjuba.ai e www contam como produção", () => {
  assert.equal(hostDeProducao("piracanjuba.ai"), true);
  assert.equal(hostDeProducao("www.piracanjuba.ai"), true);
  assert.equal(hostDeProducao("PIRACANJUBA.AI"), true);
  for (const host of ["127.0.0.1", "localhost", "piracanjuba-next.vercel.app", "piracanjuba.ai.exemplo.com", "", null, undefined]) {
    assert.equal(hostDeProducao(host), false, `host ${String(host)}`);
  }
});

test("nos hosts de teste o script não baixa o gtag nem cria dataLayer", () => {
  for (const host of ["127.0.0.1", "localhost", "piracanjuba-next-git-fix-ga4.vercel.app"]) {
    const { anexados, contexto } = rodarScript(host);
    assert.equal(anexados.length, 0, `script anexado em ${host}`);
    assert.equal(contexto.dataLayer, undefined, `dataLayer criado em ${host}`);
    assert.equal(contexto.gtag, undefined, `gtag criado em ${host}`);
  }
});

test("no domínio de produção o script baixa o gtag e configura a propriedade", () => {
  for (const host of ["piracanjuba.ai", "www.piracanjuba.ai"]) {
    const { anexados, contexto } = rodarScript(host);
    assert.equal(anexados.length, 1);
    assert.equal(anexados[0].async, true);
    assert.equal(anexados[0].src, `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`);
    assert.equal(typeof contexto.gtag, "function");
    const chamadas = (contexto.dataLayer ?? []).map((args) => Array.from(args));
    assert.equal(chamadas.length, 2);
    assert.equal(chamadas[0][0], "js");
    assert.deepEqual(chamadas[1].slice(0, 2), ["config", GA_MEASUREMENT_ID]);
    assert.equal((chamadas[1][2] as { send_page_view: boolean }).send_page_view, true);
  }
});
