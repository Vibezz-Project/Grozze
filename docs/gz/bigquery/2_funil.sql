-- Página 1 do painel: funil de campanha por estúdio.
-- Cada etapa conta a visita uma vez, e só se ocorreu depois da etapa anterior.
-- Entrada = primeiro page_view elegível da visita naquele estúdio.

CREATE OR REPLACE TABLE `PROJETO.gz_painel.funil` AS
WITH por_visita AS (
  SELECT
    studio_id,
    visita,
    MIN(IF(event_name = 'page_view', ts, NULL)) AS entrada
  FROM `PROJETO.gz_painel.eventos`
  WHERE visita IS NOT NULL
  GROUP BY studio_id, visita
),
entrada AS (
  SELECT p.studio_id, p.visita, p.entrada,
         e.dia, e.film_id, e.market_id, e.dispositivo,
         e.campanha_visita, e.origem_visita, e.midia_visita
  FROM por_visita p
  JOIN `PROJETO.gz_painel.eventos` e
    ON e.studio_id = p.studio_id AND e.visita = p.visita
   AND e.event_name = 'page_view' AND e.ts = p.entrada
  WHERE p.entrada IS NOT NULL
  QUALIFY ROW_NUMBER() OVER (PARTITION BY p.studio_id, p.visita ORDER BY e.ts) = 1
),
consulta AS (
  SELECT n.studio_id, n.visita, MIN(e.ts) AS ts
  FROM entrada n JOIN `PROJETO.gz_painel.eventos` e ON e.studio_id = n.studio_id AND e.visita = n.visita
  WHERE e.event_name = 'gz_sessions_view' AND e.ts >= n.entrada
  GROUP BY 1, 2
),
escolha AS (
  SELECT c.studio_id, c.visita, MIN(e.ts) AS ts
  FROM consulta c JOIN `PROJETO.gz_painel.eventos` e ON e.studio_id = c.studio_id AND e.visita = c.visita
  WHERE e.event_name = 'gz_showtime_select' AND e.ts >= c.ts
  GROUP BY 1, 2
),
saida AS (
  SELECT s.studio_id, s.visita, MIN(e.ts) AS ts
  FROM escolha s JOIN `PROJETO.gz_painel.eventos` e ON e.studio_id = s.studio_id AND e.visita = s.visita
  WHERE e.event_name = 'gz_exhibitor_click' AND e.ts >= s.ts
  GROUP BY 1, 2
),
-- Taxa de saída: visitas com saída após a entrada, em qualquer ordem das etapas intermediárias
saida_apos_entrada AS (
  SELECT n.studio_id, n.visita
  FROM entrada n JOIN `PROJETO.gz_painel.eventos` e ON e.studio_id = n.studio_id AND e.visita = n.visita
  WHERE e.event_name = 'gz_exhibitor_click' AND e.ts >= n.entrada
  GROUP BY 1, 2
),
cliques_brutos AS (
  SELECT dia, studio_id, COUNT(*) AS cliques_saida_brutos
  FROM `PROJETO.gz_painel.eventos`
  WHERE event_name = 'gz_exhibitor_click'
  GROUP BY 1, 2
)
SELECT
  n.dia, n.studio_id, n.film_id, n.market_id, n.dispositivo,
  n.campanha_visita AS campanha, n.origem_visita AS origem, n.midia_visita AS midia,
  COUNT(*) AS visitas_entrada,
  COUNT(c.visita) AS visitas_consulta,
  COUNT(s.visita) AS visitas_escolha,
  COUNT(x.visita) AS visitas_saida_funil,
  COUNT(a.visita) AS visitas_saida,
  -- n/d (NULL) quando não há entrada
  SAFE_DIVIDE(COUNT(a.visita), COUNT(*)) AS taxa_saida,
  ANY_VALUE(b.cliques_saida_brutos) AS cliques_saida_brutos_dia_estudio,
  CURRENT_TIMESTAMP() AS atualizado_em
FROM entrada n
LEFT JOIN consulta c ON c.studio_id = n.studio_id AND c.visita = n.visita
LEFT JOIN escolha s ON s.studio_id = n.studio_id AND s.visita = n.visita
LEFT JOIN saida x ON x.studio_id = n.studio_id AND x.visita = n.visita
LEFT JOIN saida_apos_entrada a ON a.studio_id = n.studio_id AND a.visita = n.visita
LEFT JOIN cliques_brutos b ON b.dia = n.dia AND b.studio_id = n.studio_id
GROUP BY 1, 2, 3, 4, 5, 6, 7, 8;
