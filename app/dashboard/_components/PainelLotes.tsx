"use client";
/**
 * Peças compartilhadas pelas telas "Cálculo de Produção" (/dashboard/registros) e
 * "Cálculo de Kits" (/dashboard/calculo-kits). As duas seguem o mesmo fluxo
 * (Painel de Lotes → Fila do Lote → Item) e usam estes componentes para terem
 * o MESMO visual: abas, cabeçalho, cartões de indicadores, busca e barra de ações.
 */
import Link from 'next/link';
import type { ReactNode } from 'react';

// ---------------------------------------------------------------------------
// Busca: lote, gráfica ou SKU (vários termos separados por vírgula/; /quebra de linha)
// ---------------------------------------------------------------------------
const normalizar = (s: unknown) =>
  String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().trim();

export const termosDaBusca = (busca: string) =>
  String(busca || '').split(/[,;\n]+/).map(normalizar).filter(Boolean);

export type LoteComBusca<T> = T & { skusEncontrados: string[] };

/**
 * Filtra os lotes por gráfica e pelo texto da busca. Um lote entra se QUALQUER termo
 * bater com o nome do lote, a gráfica ou algum SKU do lote (`lote.skus`).
 * `skusEncontrados` traz os SKUs que bateram, para destacar na tabela.
 */
export function filtrarLotes<T extends { filtro_producao: unknown; grafica: unknown; skus?: string[] }>(
  lotes: T[], filtroGrafica: string, busca: string
): LoteComBusca<T>[] {
  const termos = termosDaBusca(busca);
  const graficaAlvo = normalizar(filtroGrafica);
  const saida: LoteComBusca<T>[] = [];
  if (!Array.isArray(lotes)) return saida;
  for (const l of lotes) {
    if (graficaAlvo && normalizar(l.grafica) !== graficaAlvo) continue;
    if (termos.length === 0) { saida.push({ ...l, skusEncontrados: [] }); continue; }
    const nomeLote = normalizar(l.filtro_producao);
    const grafica = normalizar(l.grafica);
    const skus = (l.skus || []).map(normalizar);
    const skusEncontrados = new Set<string>();
    let bateu = false;
    for (const t of termos) {
      if (nomeLote.includes(t) || grafica.includes(t)) bateu = true;
      for (const s of skus) if (s.includes(t)) { bateu = true; skusEncontrados.add(s); }
    }
    if (bateu) saida.push({ ...l, skusEncontrados: Array.from(skusEncontrados) });
  }
  return saida;
}

/** Filtra itens da fila (SKUs / kits) pelos mesmos termos da busca. */
export function filtrarItens<T>(itens: T[], busca: string, campos: (item: T) => unknown[]): T[] {
  if (!Array.isArray(itens)) return [];
  const termos = termosDaBusca(busca);
  if (termos.length === 0) return itens;
  return itens.filter(item => {
    const valores = campos(item).map(normalizar);
    return termos.some(t => valores.some(v => v.includes(t)));
  });
}

// ---------------------------------------------------------------------------
// Abas Produção | Kits — deixa claro que as duas telas são um módulo só
// ---------------------------------------------------------------------------
export function AbasCalculo({ ativa }: { ativa: 'producao' | 'kits' }) {
  const aba = (id: 'producao' | 'kits', rota: string, icone: string, rotulo: string) => (
    <Link
      href={rota}
      className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all ${
        ativa === id ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-500 hover:text-slate-800 hover:bg-white/60'
      }`}
    >
      <i className={`fas ${icone}`}></i> {rotulo}
    </Link>
  );
  return (
    <div className="inline-flex items-center gap-1 p-1 mb-5 bg-slate-200/70 rounded-xl border border-slate-200">
      {aba('producao', '/dashboard/registros', 'fa-book-open', 'Cálculo de Produção')}
      {aba('kits', '/dashboard/calculo-kits', 'fa-box-open', 'Cálculo de Kits')}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Cabeçalho padrão
// ---------------------------------------------------------------------------
export function CabecalhoPainel({ titulo, subtitulo, children }: { titulo: string; subtitulo?: ReactNode; children?: ReactNode }) {
  return (
    <header className="mb-6 border-b border-slate-200 pb-4 flex flex-col md:flex-row md:justify-between md:items-end gap-4">
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">{titulo}</h1>
        {subtitulo && <div className="text-sm text-slate-500 font-medium mt-1">{subtitulo}</div>}
      </div>
      {children && <div className="flex flex-wrap gap-2 items-center">{children}</div>}
    </header>
  );
}

// ---------------------------------------------------------------------------
// Cartões de indicadores (4 colunas)
// ---------------------------------------------------------------------------
export type CartaoKpi = { rotulo: string; valor: ReactNode; detalhe?: ReactNode; cor: 'slate' | 'blue' | 'purple' | 'emerald' | 'indigo'; largo?: boolean };
const BORDA_KPI: Record<CartaoKpi['cor'], string> = {
  slate: 'border-l-slate-800', blue: 'border-l-blue-600', purple: 'border-l-purple-600', emerald: 'border-l-emerald-600', indigo: 'border-l-indigo-600',
};
const TEXTO_KPI: Record<CartaoKpi['cor'], string> = {
  slate: 'text-slate-800', blue: 'text-blue-800', purple: 'text-purple-900', emerald: 'text-emerald-800', indigo: 'text-indigo-800',
};
export function CartoesKpi({ cartoes }: { cartoes: CartaoKpi[] }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      {cartoes.map((c, i) => (
        <div key={i} className={`bg-white border border-slate-200 p-4 rounded-xl shadow-sm border-l-4 ${BORDA_KPI[c.cor]} ${c.largo ? 'md:col-span-2' : ''}`}>
          <span className="text-[10px] uppercase font-bold text-slate-500 block">{c.rotulo}</span>
          <span className={`text-lg font-black block ${TEXTO_KPI[c.cor]}`}>{c.valor}</span>
          {c.detalhe && <span className="text-xs text-slate-500 font-bold">{c.detalhe}</span>}
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Barra de busca + filtro de gráfica
// ---------------------------------------------------------------------------
export function BuscaLotes({
  busca, onBusca, placeholder, graficas, filtroGrafica, onFiltroGrafica, totalVisivel, totalGeral, rotuloItens = 'lotes',
}: {
  busca: string; onBusca: (v: string) => void; placeholder: string;
  graficas?: string[]; filtroGrafica?: string; onFiltroGrafica?: (v: string) => void;
  totalVisivel?: number; totalGeral?: number; rotuloItens?: string;
}) {
  return (
    <div className="flex flex-col md:flex-row md:items-center gap-3 mb-4 p-3 bg-slate-50 border border-slate-200 rounded-xl shadow-sm">
      <div className="relative flex-1 flex items-center bg-white border border-slate-200 rounded-lg px-3 focus-within:ring-2 focus-within:ring-blue-500/20 focus-within:border-blue-500 transition-all">
        <i className="fas fa-search text-slate-400 text-sm mr-2"></i>
        <input
          type="text" value={busca} onChange={(e) => onBusca(e.target.value)} placeholder={placeholder}
          className="w-full py-2.5 text-sm font-medium text-slate-800 bg-transparent outline-none placeholder:text-slate-400"
        />
        {busca && (
          <button onClick={() => onBusca('')} className="text-slate-400 hover:text-slate-700 font-bold text-lg leading-none ml-2" title="Limpar busca">&times;</button>
        )}
      </div>
      {graficas && onFiltroGrafica && (
        <select
          value={filtroGrafica} onChange={(e) => onFiltroGrafica(e.target.value)}
          className="w-full md:w-auto border border-slate-200 rounded-lg p-2.5 text-sm font-bold text-slate-700 bg-white outline-none cursor-pointer focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
        >
          <option value="">Todas as gráficas</option>
          {graficas.map(g => <option key={g} value={g}>{g}</option>)}
        </select>
      )}
      {totalGeral !== undefined && totalVisivel !== undefined && (
        <span className="text-xs font-bold text-slate-500 whitespace-nowrap">
          {totalVisivel === totalGeral ? `${totalGeral} ${rotuloItens}` : `${totalVisivel} de ${totalGeral} ${rotuloItens}`}
        </span>
      )}
    </div>
  );
}

/** Mostra, abaixo do nome do lote, quais SKUs bateram com a busca. */
export function SkusEncontrados({ skus }: { skus: string[] }) {
  if (!skus || skus.length === 0) return null;
  const visiveis = skus.slice(0, 4);
  return (
    <div className="flex flex-wrap gap-1 mt-1">
      {visiveis.map(s => (
        <span key={s} className="text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200 rounded px-1.5 py-0.5">
          <i className="fas fa-search mr-1 opacity-60"></i>{s}
        </span>
      ))}
      {skus.length > visiveis.length && <span className="text-[10px] font-bold text-amber-700">+{skus.length - visiveis.length}</span>}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Barra de ação em massa (lotes selecionados)
// ---------------------------------------------------------------------------
export function BarraAcaoMassa({ quantidade, rotulo, children }: { quantidade: number; rotulo: string; children: ReactNode }) {
  if (quantidade <= 0) return null;
  return (
    <div className="bg-indigo-900 border-x border-t border-indigo-900 p-4 rounded-t-lg flex flex-col lg:flex-row lg:justify-between lg:items-center gap-3 shadow-lg relative z-10 -mb-px">
      <span className="font-black text-indigo-100 uppercase text-sm tracking-wide">
        <i className="fas fa-layer-group mr-2 text-indigo-400"></i> {quantidade} {rotulo}
      </span>
      <div className="flex flex-wrap gap-3 items-center">{children}</div>
    </div>
  );
}

/** Linha "nenhum resultado" padrão para as tabelas. */
export function LinhaVazia({ colunas, texto }: { colunas: number; texto: string }) {
  return (
    <tr>
      <td colSpan={colunas} className="p-8 text-center text-sm text-slate-400 font-medium">
        <i className="fas fa-search mr-2"></i>{texto}
      </td>
    </tr>
  );
}
