-- Volta do helper do cron à versão sem x-cron-secret (definição lida em produção em 2026-12-19).
-- Rodar só DEPOIS de republicar as funções anteriores: as novas respondem 401 sem o segredo.
-- O timeout de 60 s existe em produção, mas não na base versionada (20260503000000). Fica o de produção:
-- sem ele vale o padrão do pg_net, 5 s. As permissões não mudam nem na ida nem na volta.
create or replace function public.invoke_edge_function(function_name text)
returns bigint language plpgsql security definer set search_path to 'public'
as $function$
DECLARE
  proj_url TEXT := 'https://oinweocqcptwxqsztlcl.supabase.co';
  anon_key TEXT := 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9pbndlb2NxY3B0d3hxc3p0bGNsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc4MDA2NTUsImV4cCI6MjA5MzM3NjY1NX0.TFstJJgPZDauChUdhuBAcL8KX5FtGONaVNao7FU5lMQ';
  request_id BIGINT;
BEGIN
  SELECT net.http_post(
    url := proj_url || '/functions/v1/' || function_name,
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || anon_key
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  ) INTO request_id;

  RETURN request_id;
END;
$function$;
