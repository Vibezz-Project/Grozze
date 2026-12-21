-- Página 2 do painel: peças internas da LP (placement_id + creative_id).
-- O criativo de aquisição (utm_content do anúncio) fica em coluna separada.
-- CTR fica NULL (n/d) quando não há impressão.

CREATE OR REPLACE TABLE `PROJETO.gz_painel.criativos` AS
SELECT
  dia, studio_id, placement_id, creative_id, film_id, dispositivo,
  campanha_visita AS campanha,
  criativo_aquisicao_visita AS criativo_aquisicao,
  COUNTIF(event_name = 'gz_creative_view') AS impressoes_visiveis,
  COUNTIF(event_name = 'gz_creative_click') AS cliques,
  IF(COUNTIF(event_name = 'gz_creative_view') = 0, NULL,
     COUNTIF(event_name = 'gz_creative_click') / COUNTIF(event_name = 'gz_creative_view')) AS ctr,
  CURRENT_TIMESTAMP() AS atualizado_em
FROM `PROJETO.gz_painel.eventos`
WHERE event_name IN ('gz_creative_view', 'gz_creative_click')
GROUP BY 1, 2, 3, 4, 5, 6, 7, 8;
