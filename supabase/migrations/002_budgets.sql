-- ============================================================
-- MIS FINANZAS — Presupuestos (límites de gasto mensual y anual)
-- Ejecutar completo en: Supabase Dashboard → SQL Editor
-- ============================================================

CREATE TABLE IF NOT EXISTS public.budgets (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  anio          INTEGER NOT NULL CHECK (anio BETWEEN 2000 AND 2100),
  -- NULL = límite general (todos los egresos)
  category_id   UUID REFERENCES public.categories(id) ON DELETE CASCADE,
  monto_mensual NUMERIC(18,2) CHECK (monto_mensual > 0),
  monto_anual   NUMERIC(18,2) CHECK (monto_anual > 0),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (monto_mensual IS NOT NULL OR monto_anual IS NOT NULL)
);

-- Un solo límite por categoría y año, y un solo límite general por año
CREATE UNIQUE INDEX IF NOT EXISTS uq_budgets_categoria
  ON public.budgets(user_id, anio, category_id) WHERE category_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_budgets_general
  ON public.budgets(user_id, anio) WHERE category_id IS NULL;
CREATE INDEX IF NOT EXISTS idx_budgets_category ON public.budgets(category_id);

DROP TRIGGER IF EXISTS trg_budgets_updated_at ON public.budgets;
CREATE TRIGGER trg_budgets_updated_at
  BEFORE UPDATE ON public.budgets
  FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

ALTER TABLE public.budgets ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.budgets TO authenticated;

DROP POLICY IF EXISTS "budgets: select" ON public.budgets;
DROP POLICY IF EXISTS "budgets: insert" ON public.budgets;
DROP POLICY IF EXISTS "budgets: update" ON public.budgets;
DROP POLICY IF EXISTS "budgets: delete" ON public.budgets;
CREATE POLICY "budgets: select" ON public.budgets FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "budgets: insert" ON public.budgets FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "budgets: update" ON public.budgets FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "budgets: delete" ON public.budgets FOR DELETE USING (auth.uid() = user_id);
