-- Monitoramento: eventos sem chave de visita ficam fora do funil.
-- Acompanhar a cobertura por dia e estúdio; queda grande indica problema na coleta.

CREATE OR REPLACE TABLE `PROJETO.gz_painel.cobertura` AS
SELECT
  dia, studio_id, event_name,
  COUNT(*) AS eventos,
  COUNTIF(visita IS NULL) AS eventos_sem_visita,
  SAFE_DIVIDE(COUNTIF(visita IS NOT NULL), COUNT(*)) AS cobertura,
  COUNTIF(schema_version IS NULL OR schema_version != '1.0') AS eventos_fora_do_contrato,
  CURRENT_TIMESTAMP() AS atualizado_em
FROM `PROJETO.gz_painel.eventos`
GROUP BY 1, 2, 3;
