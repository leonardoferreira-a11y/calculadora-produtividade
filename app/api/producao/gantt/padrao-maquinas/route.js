import pool from '@/lib/db';
import { NextResponse } from 'next/server';
import { exigirAdminApi, exigirSessaoApi } from '@/lib/auth-api';

export const dynamic = 'force-dynamic';

// Padrão de quantidade de máquinas do Gantt por gráfica (definido pelo ADMIN).
// config = { "<maquina_id>": { usadas: number, modo: 'DILUIR'|'CONCORRENTE'|'MISTÃO' } }

let tabelaGarantida = false;
async function garantirTabela() {
  if (tabelaGarantida) return;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS gantt_padrao_maquinas (
      grafica        TEXT PRIMARY KEY,
      config         JSONB NOT NULL DEFAULT '{}'::jsonb,
      atualizado_em  TIMESTAMPTZ NOT NULL DEFAULT now(),
      atualizado_por TEXT
    )`);
  tabelaGarantida = true;
}

const MODOS = new Set(['DILUIR', 'CONCORRENTE', 'MISTÃO']);

function sanitizarConfig(config) {
  const limpo = {};
  if (!config || typeof config !== 'object') return limpo;
  for (const [id, v] of Object.entries(config)) {
    if (!v || typeof v !== 'object') continue;
    const usadas = Math.max(1, Math.floor(Number(v.usadas) || 1));
    const modo = String(v.modo || 'DILUIR').toUpperCase();
    limpo[String(id).trim()] = { usadas, modo: MODOS.has(modo) ? modo : 'DILUIR' };
  }
  return limpo;
}

export async function GET(request) {
  const { usuario, recusa } = await exigirSessaoApi();
  if (recusa) return recusa;

  try {
    const grafica = new URL(request.url).searchParams.get('grafica');
    if (!grafica) return NextResponse.json({ message: 'Gráfica obrigatória' }, { status: 400 });

    await garantirTabela();
    const { rows } = await pool.query(
      `SELECT config, atualizado_em, atualizado_por FROM gantt_padrao_maquinas WHERE grafica = UPPER(TRIM($1))`,
      [grafica]
    );
    const linha = rows[0];
    const pode_editar = usuario.ehAdmin === true;
    return NextResponse.json(
      linha
        ? { config: linha.config || {}, atualizado_em: linha.atualizado_em, atualizado_por: linha.atualizado_por, pode_editar }
        : { config: null, pode_editar },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
}

export async function PUT(request) {
  const { usuario, recusa } = await exigirAdminApi();
  if (recusa) return recusa;

  try {
    const { grafica, config } = await request.json();
    if (!grafica) return NextResponse.json({ message: 'Gráfica obrigatória' }, { status: 400 });

    await garantirTabela();
    const limpo = sanitizarConfig(config);
    await pool.query(
      `INSERT INTO gantt_padrao_maquinas (grafica, config, atualizado_em, atualizado_por)
       VALUES (UPPER(TRIM($1)), $2::jsonb, now(), $3)
       ON CONFLICT (grafica) DO UPDATE
         SET config = EXCLUDED.config, atualizado_em = now(), atualizado_por = EXCLUDED.atualizado_por`,
      [grafica, JSON.stringify(limpo), usuario.nome]
    );
    return NextResponse.json({ message: 'Padrão salvo.', config: limpo }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
}
