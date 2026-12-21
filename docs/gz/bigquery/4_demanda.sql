-- Página 3 do painel: demanda e oferta. Cada situação da programação em sua coluna:
-- sem programação na praça não é erro, e sem resultado após filtro não é falta de oferta.

CREATE OR REPLACE TABLE `PROJETO.gz_painel.demanda` AS
SELECT
  dia, studio_id, film_id, market_id, dispositivo,
  COUNT(*) AS consultas,
  COUNTIF(schedule_status = 'available') AS consultas_com_resultado,
  COUNTIF(schedule_status = 'no_sessions') AS consultas_sem_programacao,
  COUNTIF(schedule_status = 'no_filter_match') AS consultas_sem_resultado_filtro,
  COUNTIF(schedule_status = 'error') AS erros,
  CURRENT_TIMESTAMP() AS atualizado_em
FROM `PROJETO.gz_painel.eventos`
WHERE event_name = 'gz_sessions_view'
GROUP BY 1, 2, 3, 4, 5;

-- Saídas por rede (mostrar só com volume: o painel esconde abaixo de um mínimo).
CREATE OR REPLACE TABLE `PROJETO.gz_painel.saidas_por_rede` AS
SELECT
  dia, studio_id, film_id, market_id, exhibitor_id, destination_type,
  COUNT(*) AS cliques_saida,
  COUNT(DISTINCT visita) AS visitas_com_saida,
  CURRENT_TIMESTAMP() AS atualizado_em
FROM `PROJETO.gz_painel.eventos`
WHERE event_name = 'gz_exhibitor_click'
GROUP BY 1, 2, 3, 4, 5, 6;
