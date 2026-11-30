"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import {
  BarChart3,
  BookOpen,
  Flower2,
  Home,
  Landmark,
  Building2,
  Car,
  HeartHandshake,
  MoreHorizontal,
  X,
  Trash2,
  Pill,
  BusFront,
  Phone,
  Package,
  MessageSquare,
  Info,
  Trophy,
  Newspaper,
  Bell,
  Users,
} from "lucide-react";

const mobileMainNav = [
  { to: "/", label: "Início", icon: Home },
  { to: "/camara", label: "Câmara", icon: Landmark },
  { to: "/prefeitura", label: "Prefeitura", icon: Building2 },
];

// Dados PBA leva ao hub /dados-pba — primeiro item pra dar destaque.
const mobileMoreNav = [
  { to: "/dados-pba", label: "Dados PBA", icon: BarChart3 },
  { to: "/vereadores", label: "Vereadores", icon: Users },
  { to: "/coleta-lixo", label: "Coleta de Lixo", icon: Trash2 },
  { to: "/plantao-farmacias", label: "Plantão Farmácias", icon: Pill },
  { to: "/horarios-onibus", label: "Horários de Ônibus", icon: BusFront },
  { to: "/saudades-pba", label: "Saudades PBA", icon: Flower2 },
  { to: "/contatos", label: "Contatos Úteis", icon: Phone },
  { to: "/compra-e-venda", label: "Compra e Venda PBA", icon: Package },
  { to: "/pba-fipe", label: "PBAFipe", icon: Car },
  { to: "/zap-pba", label: "Zap PBA", icon: MessageSquare },
  { to: "/historia-pba", label: "História PBA", icon: BookOpen },
  { to: "/nota-pba", label: "Nota PBA", icon: Trophy },
  { to: "/anuncie", label: "Anuncie", icon: HeartHandshake },
  { to: "/acompanhar", label: "Favoritos e avisos", icon: Bell },
  { to: "/na-midia", label: "Na mídia", icon: Newspaper },
  { to: "/sobre", label: "Sobre", icon: Info },
];

export default function MobileBottomNav() {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);
  const botaoMaisRef = useRef<HTMLButtonElement>(null);
  const fecharRef = useRef<HTMLButtonElement>(null);
  const painelId = useId();

  // Fecha o painel e devolve o foco ao botão "Mais" (Esc e botão de fechar).
  const fecharMenu = () => {
    setMoreOpen(false);
    botaoMaisRef.current?.focus();
  };

  // Ao abrir, o foco vai para o painel (ele vem antes da barra no DOM); Esc fecha.
  // Não há trava de foco: Tab segue livre para o resto da página.
  useEffect(() => {
    if (!moreOpen) return;
    fecharRef.current?.focus({ preventScroll: true });
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMoreOpen(false);
        botaoMaisRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [moreOpen]);

  const isActive = (to: string) =>
    pathname === to ||
    (to === "/camara" &&
      (pathname.startsWith("/vereadores") || pathname.startsWith("/atuacao-parlamentar")));

  // /vereadores também está em "Mais", mas o destaque fica só em "Câmara".
  const isMoreActive = mobileMoreNav.some(
    (item) => item.to !== "/anuncie" && item.to !== "/vereadores" && isActive(item.to)
  );

  return (
    <>
      {/* Os itens ficam sempre no HTML, para robôs de busca e leitura sem JS
          (achado LINK-02 da auditoria de SEO de 2026-11-17). Fechado, o painel
          some por CSS (display: none), fora da tabulação e da árvore de acessibilidade. */}
      <div
        className={`md:hidden fixed inset-0 z-40 bg-black/40 ${moreOpen ? "" : "hidden"}`}
        onClick={() => setMoreOpen(false)}
      >
        <div
          id={painelId}
          className="absolute bottom-20 left-4 right-4 bg-card rounded-2xl border shadow-lg p-4 safe-area-bottom"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-semibold text-foreground">Mais seções</span>
            <button
              ref={fecharRef}
              type="button"
              onClick={fecharMenu}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full hover:bg-secondary"
              aria-label="Fechar menu"
            >
              <X className="w-5 h-5 text-muted-foreground" />
            </button>
          </div>
          <div className="flex flex-col gap-1 max-h-[60vh] overflow-y-auto scrollbar-hide">
            {mobileMoreNav.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.to);
              const isAnuncie = item.to === "/anuncie";
              const isCompraVenda = item.to === "/compra-e-venda";
              const isZapPba = item.to === "/zap-pba";
              const isDadosPba = item.to === "/dados-pba";
              const isHistoriaPba = item.to === "/historia-pba";
              const isNotaPba = item.to === "/nota-pba";
              return (
                <Link
                  key={item.to}
                  href={item.to}
                  onClick={() => setMoreOpen(false)}
                  className={`flex items-center gap-3 px-3 py-3 rounded-xl min-h-[44px] transition-colors ${
                    active
                      ? "bg-primary/10 text-primary"
                      : isAnuncie
                      ? "text-[#25D366]"
                      : "text-muted-foreground hover:bg-secondary"
                  }`}
                >
                  <Icon
                    className={`w-5 h-5 shrink-0 ${
                      isAnuncie ? "text-[#25D366]" : isZapPba ? "text-[#25D366]" : ""
                    }`}
                  />
                  {isCompraVenda ? (
                    <span className="text-base font-medium">
                      Compra e Venda{" "}
                      <span className="text-[#25D366] font-semibold">PBA</span>
                    </span>
                  ) : isZapPba ? (
                    <span className="text-base font-medium">
                      Zap <span className="text-[#25D366] font-semibold">PBA</span>
                    </span>
                  ) : isDadosPba ? (
                    <span className="text-base font-medium">
                      Dados <span className="text-[#25D366] font-semibold">PBA</span>
                    </span>
                  ) : isHistoriaPba ? (
                    <span className="text-base font-medium">
                      História <span className="text-[#25D366] font-semibold">PBA</span>
                    </span>
                  ) : isNotaPba ? (
                    <span className="text-base font-medium">
                      Nota <span className="text-[#25D366] font-semibold">PBA</span>
                    </span>
                  ) : isAnuncie ? (
                    <span className="text-base font-semibold text-[#25D366]">
                      Anuncie no <span className="font-bold">PBA.ai</span>
                    </span>
                  ) : (
                    <span className="text-base font-medium">{item.label}</span>
                  )}
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-card border-t safe-area-bottom"
        aria-label="Navegação principal"
      >
        <div className="flex items-center justify-around h-16">
          {mobileMainNav.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.to);
            return (
              <Link
                key={item.to}
                href={item.to}
                className={`flex flex-col items-center justify-center gap-0.5 px-3 py-1.5 rounded-xl min-w-[44px] min-h-[44px] transition-colors ${
                  active ? "text-primary bg-muted" : "text-muted-foreground"
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[11px] font-medium leading-tight">{item.label}</span>
              </Link>
            );
          })}

          <Link
            href="/anuncie"
            className={`flex flex-col items-center justify-center gap-0.5 px-3 py-1.5 rounded-xl min-w-[44px] min-h-[44px] transition-colors ${
              isActive("/anuncie") ? "text-primary bg-muted" : "text-primary"
            }`}
          >
            <HeartHandshake className="w-5 h-5" />
            <span className="text-[11px] font-medium leading-tight">Anuncie</span>
          </Link>

          <button
            ref={botaoMaisRef}
            type="button"
            onClick={() => setMoreOpen((v) => !v)}
            className={`flex flex-col items-center justify-center gap-0.5 px-3 py-1.5 rounded-xl min-w-[44px] min-h-[44px] transition-colors ${
              moreOpen || isMoreActive ? "text-primary bg-muted" : "text-muted-foreground"
            }`}
            aria-label="Mais seções"
            aria-expanded={moreOpen}
            aria-controls={painelId}
          >
            <MoreHorizontal className="w-5 h-5" />
            <span className="text-[11px] font-medium leading-tight">Mais</span>
          </button>
        </div>
      </nav>
    </>
  );
}
