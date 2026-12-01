import pool from '@/lib/db';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

// "1 dia + 02:30" | "02:30" → horas decimais
const horasDeTexto = (texto) => {
  if (!texto || texto === 'Pend.' || texto === '-') return 0;
  const s = String(texto);
  let d = 0, h = 0, m = 0;
  if (s.includes('dia')) {
    const partes = s.split('+');
    d = parseInt(partes[0]) || 0;
    const hm = (partes[1] || '').trim().split(':');
    h = parseInt(hm[0]) || 0;
    m = parseInt(hm[1]) || 0;
  } else {
    const hm = s.split(':');
    h = parseInt(hm[0]) || 0;
    m = parseInt(hm[1]) || 0;
  }
  return (d * 24) + h + (m / 60);
};

export async function GET() {
  try {
    // prod_kits tem 1 linha por COMPONENTE do kit; os totais são por KIT (como na Fila de
    // Montagem). A capa liga o kit ao SKU de miolo (prod_capas.sku_ref) — entra na busca.
    const result = await pool.query(`
      SELECT k.filtro_producao, k.grafica, k.id_codigo_kit, k.id_codigo_sku_capa, k.tiragem,
             c.dados_calculo, pc.sku_ref
      FROM prod_kits k
      LEFT JOIN kit_calculos c
        ON UPPER(TRIM(k.id_codigo_kit)) = UPPER(TRIM(c.id_codigo_kit))
       AND UPPER(TRIM(k.filtro_producao)) = UPPER(TRIM(c.filtro_producao))
       AND UPPER(TRIM(k.grafica)) = UPPER(TRIM(c.grafica))
      LEFT JOIN prod_capas pc
        ON UPPER(TRIM(k.id_codigo_sku_capa)) = UPPER(TRIM(pc.sku_capa))
       AND UPPER(TRIM(k.filtro_producao)) = UPPER(TRIM(pc.filtro_producao))
       AND UPPER(TRIM(k.grafica)) = UPPER(TRIM(pc.grafica))
      WHERE k.filtro_producao IS NOT NULL AND k.grafica IS NOT NULL
    `);

    const lotes = new Map();
    for (const r of result.rows) {
      const chave = `${r.grafica}|${r.filtro_producao}`;
      if (!lotes.has(chave)) {
        lotes.set(chave, { filtro_producao: r.filtro_producao, grafica: r.grafica, kits: new Map(), skus: new Set() });
      }
      const lote = lotes.get(chave);
      const idKit = String(r.id_codigo_kit || '').trim().toUpperCase();
      if (idKit) lote.skus.add(idKit);
      if (r.id_codigo_sku_capa) lote.skus.add(String(r.id_codigo_sku_capa).trim().toUpperCase());
      if (r.sku_ref) lote.skus.add(String(r.sku_ref).trim().toUpperCase());

      const kit = lote.kits.get(idKit) || { tiragem: 0, dados_calculo: null };
      kit.tiragem = Math.max(kit.tiragem, Number(r.tiragem) || 0);
      if (!kit.dados_calculo && r.dados_calculo) {
        let dc = r.dados_calculo;
        if (typeof dc === 'string') { try { dc = JSON.parse(dc); } catch { dc = null; } }
        kit.dados_calculo = dc;
      }
      lote.kits.set(idKit, kit);
    }

    const resposta = Array.from(lotes.values()).map(l => {
      const kits = Array.from(l.kits.values());
      return {
        filtro_producao: l.filtro_producao,
        grafica: l.grafica,
        total_skus: kits.length,
        skus_calculados: kits.filter(k => k.dados_calculo).length,
        tiragem_total: kits.reduce((acc, k) => acc + k.tiragem, 0),
        tempo_total_decimal: kits.reduce((acc, k) => {
          const dc = k.dados_calculo;
          if (!dc) return acc;
          return acc + horasDeTexto(dc.encaixotamento?.resultado?.totais?.total) + horasDeTexto(dc.shrink?.resultado?.totais?.total);
        }, 0),
        skus: Array.from(l.skus),
      };
    }).sort((a, b) => String(b.filtro_producao).localeCompare(String(a.filtro_producao)));

    return NextResponse.json(resposta, { status: 200 });
  } catch (error) {
    console.error("Erro na API de buscar filtros de kits:", error);
    return NextResponse.json({ message: "Erro interno." }, { status: 500 });
  }
}
