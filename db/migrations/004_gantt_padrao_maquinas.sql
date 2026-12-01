-- ---------------------------------------------------------------------------
-- CalculArco — padrão de quantidade de máquinas do Gantt (por gráfica)
--
-- O ADMIN define, para cada gráfica, quantas unidades de cada máquina o Gantt
-- usa e o modo de operação (Diluir / Concorrente / Mistão). Todo usuário abre
-- o Gantt com esse padrão; pode editar na sessão e voltar ao padrão por botão.
--
-- config = { "<maquina_id>": { "usadas": 3, "modo": "CONCORRENTE" }, ... }
--
-- Idempotente (a API também cria a tabela se ela não existir):
--   psql "$DATABASE_URL" -f db/migrations/004_gantt_padrao_maquinas.sql
-- ---------------------------------------------------------------------------

BEGIN;

CREATE TABLE IF NOT EXISTS gantt_padrao_maquinas (
  grafica        TEXT PRIMARY KEY,
  config         JSONB NOT NULL DEFAULT '{}'::jsonb,
  atualizado_em  TIMESTAMPTZ NOT NULL DEFAULT now(),
  atualizado_por TEXT
);

COMMIT;
