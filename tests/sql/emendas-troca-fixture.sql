-- Troca das emendas estaduais de um ano pelo sync-emendas: tudo ou nada, e sem repetir.
CREATE TABLE public.emendas_parlamentares (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY, parlamentar_nome text NOT NULL, parlamentar_esfera text DEFAULT 'federal',
  valor_empenhado numeric DEFAULT 0, valor_pago numeric DEFAULT 0, objeto text, ano integer NOT NULL, fonte_url text,
  atualizado_em timestamptz NOT NULL DEFAULT now()
);
