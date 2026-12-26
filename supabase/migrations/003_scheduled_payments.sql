-- ============================================================
-- MIS FINANZAS — Pagos programados y dinero separado para cubrirlos
-- Ejecutar completo en: Supabase Dashboard → SQL Editor
-- ============================================================

CREATE TABLE IF NOT EXISTS public.scheduled_payments (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  nombre            TEXT NOT NULL,
  monto             NUMERIC(18,2) NOT NULL CHECK (monto > 0),
  fecha_vencimiento DATE NOT NULL,
  -- Día original, para que un pago del 31 no quede en 28 después de febrero
  dia_vencimiento   INTEGER NOT NULL CHECK (dia_vencimiento BETWEEN 1 AND 31),
  -- Cada cuántos meses se repite; NULL = una sola vez
  frecuencia_meses  INTEGER CHECK (frecuencia_meses > 0),
  category_id       UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  -- Lo que ya estaba separado al registrar el pago
  ahorro_inicial    NUMERIC(18,2) NOT NULL DEFAULT 0 CHECK (ahorro_inicial >= 0),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_scheduled_payments_user  ON public.scheduled_payments(user_id, fecha_vencimiento);
CREATE INDEX IF NOT EXISTS idx_scheduled_payments_categ ON public.scheduled_payments(category_id);

DROP TRIGGER IF EXISTS trg_scheduled_payments_updated_at ON public.scheduled_payments;
CREATE TRIGGER trg_scheduled_payments_updated_at
  BEFORE UPDATE ON public.scheduled_payments
  FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

-- Dinero separado para el próximo vencimiento de cada pago
CREATE TABLE IF NOT EXISTS public.scheduled_payment_savings (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  payment_id UUID NOT NULL REFERENCES public.scheduled_payments(id) ON DELETE CASCADE,
  monto      NUMERIC(18,2) NOT NULL CHECK (monto > 0),
  fecha      DATE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_scheduled_savings_payment ON public.scheduled_payment_savings(payment_id);
CREATE INDEX IF NOT EXISTS idx_scheduled_savings_user    ON public.scheduled_payment_savings(user_id);

ALTER TABLE public.scheduled_payments        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scheduled_payment_savings ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.scheduled_payments        TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.scheduled_payment_savings TO authenticated;

DROP POLICY IF EXISTS "scheduled_payments: propios" ON public.scheduled_payments;
CREATE POLICY "scheduled_payments: propios" ON public.scheduled_payments
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "scheduled_payment_savings: propios" ON public.scheduled_payment_savings;
CREATE POLICY "scheduled_payment_savings: propios" ON public.scheduled_payment_savings
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (SELECT 1 FROM public.scheduled_payments p WHERE p.id = payment_id AND p.user_id = auth.uid())
  );

-- Registra el egreso, vacía lo separado y programa el siguiente vencimiento
-- (o elimina el pago si era de una sola vez), todo en una transacción.
-- Corre con los permisos del usuario, así que RLS sigue aplicando.
CREATE OR REPLACE FUNCTION public.pagar_programado(
  p_id UUID, p_monto NUMERIC, p_fecha DATE, p_account_id UUID DEFAULT NULL
) RETURNS VOID
LANGUAGE plpgsql SECURITY INVOKER SET search_path = ''
AS $$
DECLARE
  pago   public.scheduled_payments;
  mes    DATE;
BEGIN
  SELECT * INTO pago FROM public.scheduled_payments
  WHERE id = p_id AND user_id = auth.uid() FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'El pago programado no existe';
  END IF;

  INSERT INTO public.transactions (user_id, tipo, monto, fecha, category_id, account_id, detalle)
  VALUES (pago.user_id, 'egreso', p_monto, p_fecha, pago.category_id, p_account_id, pago.nombre);

  IF pago.frecuencia_meses IS NULL THEN
    DELETE FROM public.scheduled_payments WHERE id = pago.id;
    RETURN;
  END IF;

  DELETE FROM public.scheduled_payment_savings WHERE payment_id = pago.id;

  mes := (date_trunc('month', pago.fecha_vencimiento::timestamp)
          + make_interval(months => pago.frecuencia_meses))::date;
  UPDATE public.scheduled_payments
  SET ahorro_inicial = 0,
      fecha_vencimiento = mes - 1 + LEAST(
        pago.dia_vencimiento,
        EXTRACT(DAY FROM mes + INTERVAL '1 month' - INTERVAL '1 day')::int)
  WHERE id = pago.id;
END;
$$;

REVOKE ALL ON FUNCTION public.pagar_programado(UUID, NUMERIC, DATE, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.pagar_programado(UUID, NUMERIC, DATE, UUID) TO authenticated;

-- Que la API vea las tablas nuevas de inmediato
NOTIFY pgrst, 'reload schema';
