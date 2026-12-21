-- Acesso por estúdio na fonte de dados: cada cliente lê só as linhas do seu studio_id.
-- Filtro no painel não é segurança. Clientes não recebem acesso a `eventos`
-- nem à exportação do GA4: só às tabelas agregadas abaixo.
-- Troque os grupos pelos reais. Repita para cada estúdio e cada tabela.

-- Vibezz: visão consolidada
CREATE OR REPLACE ROW ACCESS POLICY vibezz_tudo ON `PROJETO.gz_painel.funil`
  GRANT TO ('group:painel-vibezz@vibezz.com') FILTER USING (TRUE);
-- Disney: só os próprios agregados
CREATE OR REPLACE ROW ACCESS POLICY disney ON `PROJETO.gz_painel.funil`
  GRANT TO ('group:painel-disney@EXEMPLO.com') FILTER USING (studio_id = 'disney');

CREATE OR REPLACE ROW ACCESS POLICY vibezz_tudo ON `PROJETO.gz_painel.criativos`
  GRANT TO ('group:painel-vibezz@vibezz.com') FILTER USING (TRUE);
CREATE OR REPLACE ROW ACCESS POLICY disney ON `PROJETO.gz_painel.criativos`
  GRANT TO ('group:painel-disney@EXEMPLO.com') FILTER USING (studio_id = 'disney');

CREATE OR REPLACE ROW ACCESS POLICY vibezz_tudo ON `PROJETO.gz_painel.demanda`
  GRANT TO ('group:painel-vibezz@vibezz.com') FILTER USING (TRUE);
CREATE OR REPLACE ROW ACCESS POLICY disney ON `PROJETO.gz_painel.demanda`
  GRANT TO ('group:painel-disney@EXEMPLO.com') FILTER USING (studio_id = 'disney');

CREATE OR REPLACE ROW ACCESS POLICY vibezz_tudo ON `PROJETO.gz_painel.saidas_por_rede`
  GRANT TO ('group:painel-vibezz@vibezz.com') FILTER USING (TRUE);
CREATE OR REPLACE ROW ACCESS POLICY disney ON `PROJETO.gz_painel.saidas_por_rede`
  GRANT TO ('group:painel-disney@EXEMPLO.com') FILTER USING (studio_id = 'disney');

-- Atenção: CREATE OR REPLACE TABLE apaga as políticas da tabela. Se as agregadas forem
-- recriadas a cada dia, reaplique este arquivo depois delas (mesma consulta programada)
-- ou troque o CREATE OR REPLACE por DELETE + INSERT nas consultas 2 a 4.
