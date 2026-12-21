-- Tabela de eventos tratada do contrato gz (uma linha por evento).
-- Troque PROJETO, analytics_PROPRIEDADE (exportação GA4) e gz_painel (conjunto do painel).
-- Produção e QA ficam em conjuntos separados: rode uma cópia para cada um.
-- Atualização: consulta programada diária, depois que a partição de ontem fecha.

CREATE OR REPLACE TABLE `PROJETO.gz_painel.eventos`
PARTITION BY dia
CLUSTER BY studio_id, event_name AS
WITH bruto AS (
  SELECT
    PARSE_DATE('%Y%m%d', event_date) AS dia,
    TIMESTAMP_MICROS(event_timestamp) AS ts,
    event_name,
    user_pseudo_id,
    (SELECT value.int_value FROM UNNEST(event_params) WHERE key = 'ga_session_id') AS ga_session_id,
    (SELECT value.string_value FROM UNNEST(event_params) WHERE key = 'schema_version') AS schema_version,
    (SELECT value.string_value FROM UNNEST(event_params) WHERE key = 'environment') AS environment,
    (SELECT value.string_value FROM UNNEST(event_params) WHERE key = 'studio_id') AS studio_id,
    (SELECT value.string_value FROM UNNEST(event_params) WHERE key = 'page_type') AS page_type,
    (SELECT COALESCE(value.string_value, CAST(value.int_value AS STRING)) FROM UNNEST(event_params) WHERE key = 'film_id') AS film_id,
    (SELECT COALESCE(value.string_value, CAST(value.int_value AS STRING)) FROM UNNEST(event_params) WHERE key = 'market_id') AS market_id,
    (SELECT COALESCE(value.string_value, CAST(value.int_value AS STRING)) FROM UNNEST(event_params) WHERE key = 'cinema_id') AS cinema_id,
    (SELECT value.string_value FROM UNNEST(event_params) WHERE key = 'exhibitor_id') AS exhibitor_id,
    (SELECT COALESCE(value.string_value, CAST(value.int_value AS STRING)) FROM UNNEST(event_params) WHERE key = 'showtime_id') AS showtime_id,
    (SELECT value.string_value FROM UNNEST(event_params) WHERE key = 'session_date') AS session_date,
    (SELECT value.string_value FROM UNNEST(event_params) WHERE key = 'session_format') AS session_format,
    (SELECT value.string_value FROM UNNEST(event_params) WHERE key = 'session_language') AS session_language,
    (SELECT value.string_value FROM UNNEST(event_params) WHERE key = 'placement_id') AS placement_id,
    (SELECT value.string_value FROM UNNEST(event_params) WHERE key = 'creative_id') AS creative_id,
    (SELECT value.string_value FROM UNNEST(event_params) WHERE key = 'schedule_status') AS schedule_status,
    (SELECT COALESCE(value.int_value, CAST(value.double_value AS INT64)) FROM UNNEST(event_params) WHERE key = 'result_count') AS result_count,
    (SELECT value.string_value FROM UNNEST(event_params) WHERE key = 'destination_type') AS destination_type,
    (SELECT value.string_value FROM UNNEST(event_params) WHERE key = 'destination_host') AS destination_host,
    device.category AS dispositivo,
    -- Campanha do evento (UTMs da URL de entrada)
    collected_traffic_source.manual_source AS utm_source,
    collected_traffic_source.manual_medium AS utm_medium,
    collected_traffic_source.manual_campaign_name AS utm_campaign,
    collected_traffic_source.manual_content AS utm_content,
    collected_traffic_source.manual_campaign_id AS utm_id
  FROM `PROJETO.analytics_PROPRIEDADE.events_*`
  WHERE event_name IN ('page_view', 'gz_sessions_view', 'gz_showtime_select',
                       'gz_exhibitor_click', 'gz_creative_view', 'gz_creative_click',
                       'gz_trailer_start', 'gz_trailer_open')
)
SELECT
  *,
  -- Visita = chaves pseudônimas da exportação. Sem uma delas, a linha fica sem visita
  -- (contada em volume bruto e na cobertura, fora do funil).
  IF(user_pseudo_id IS NOT NULL AND ga_session_id IS NOT NULL,
     CONCAT(user_pseudo_id, '.', CAST(ga_session_id AS STRING)), NULL) AS visita,
  -- Campanha da visita: a primeira informada nela, valendo para todos os eventos da visita
  FIRST_VALUE(utm_campaign IGNORE NULLS) OVER visita_ordem AS campanha_visita,
  FIRST_VALUE(utm_source IGNORE NULLS) OVER visita_ordem AS origem_visita,
  FIRST_VALUE(utm_medium IGNORE NULLS) OVER visita_ordem AS midia_visita,
  FIRST_VALUE(utm_content IGNORE NULLS) OVER visita_ordem AS criativo_aquisicao_visita
FROM bruto
WHERE studio_id IS NOT NULL  -- só o contrato gz (páginas de estúdio)
WINDOW visita_ordem AS (
  PARTITION BY user_pseudo_id, ga_session_id ORDER BY ts
  ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING
);
