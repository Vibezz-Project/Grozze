# Mensuração das páginas de estúdio (contrato gz 1.0)

Vale para `/distribuidora/[slug]` (vitrine), `/distribuidora/[slug]/filme/[id]` (ficha) e `/distribuidora/[slug]/noticia/[id]`. Foi validado com a Disney, e a mesma taxonomia serve aos demais estúdios.

| Papel     | Responsável                                               |
| --------- | --------------------------------------------------------- |
| Front-end | disparo dos eventos (`src/shared/lib/gz.ts`, `GzTracker`) |
| Dados     | GTM, GA4 e as tabelas do BigQuery (este diretório)        |
| BI        | cálculo e publicação do painel (`bigquery/2` a `6`)       |
| Produto   | significado dos eventos e aceite                          |

Nas páginas de estúdio, o `track()` do site principal fica desligado. A medição ali é feita só por este contrato, sem os eventos genéricos de clique, rolagem ou saída de `docs/datalayer.md`.

## 1. Contrato

Cada evento é um push com o objeto `gz` completo:

```js
window.dataLayer.push({
  event: 'gz_showtime_select',
  gz: {
    schema_version: '1.0',
    environment: 'qa',
    studio_id: 'disney',
    page_type: 'film',
    film_id: '22941',
    market_id: '3550308',
    cinema_id: '1234',
    exhibitor_id: 'cinemark',
    showtime_id: '987654',
    session_date: '2026-12-21',
    session_format: '3d',
    session_language: 'legendado',
  },
});
```

| Campo                                          | Quando                              | Origem                                                                                                                                                           |
| ---------------------------------------------- | ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `schema_version`                               | sempre                              | `'1.0'`                                                                                                                                                          |
| `environment`                                  | sempre                              | `qa`, a menos que o build defina `NEXT_PUBLIC_GZ_ENV=prod`                                                                                                       |
| `studio_id`                                    | sempre                              | slug da rota, conferido no catálogo (`src/data/distributors.json`); estúdio fora do catálogo não é medido                                                        |
| `page_type`                                    | sempre                              | `studio_home`, `film` ou `news` (notícia do estúdio, uma extensão do contrato)                                                                                   |
| `film_id`                                      | ficha, ou evento ligado a um filme  | id do catálogo                                                                                                                                                   |
| `market_id`                                    | quando há praça                     | id da cidade no catálogo (`/api/cities`) da praça escolhida pela pessoa, nunca a cidade que o GA4 infere                                                         |
| `cinema_id`, `showtime_id`                     | sessão                              | ids do catálogo. O catálogo não tem id por sessão, então `showtime_id` é a composição estável `filme\|cinema\|data\|sala\|hora`, feita só de códigos do catálogo |
| `exhibitor_id`                                 | sessão                              | código da rede, gerado do nome no catálogo (`Cinemark` vira `cinemark`), porque a API não tem id de rede                                                         |
| `session_date`                                 | sessão; consulta com data escolhida | `AAAA-MM-DD`                                                                                                                                                     |
| `session_format`, `session_language`           | sessão                              | código do rótulo (`IMAX 3D` vira `imax_3d`, `Legendado` vira `legendado`)                                                                                        |
| `placement_id`, `creative_id`                  | criativos                           | atributos `data-gz-placement` e `data-gz-creative` da peça                                                                                                       |
| `schedule_status`, `result_count`              | `gz_sessions_view`                  | estado da programação renderizada                                                                                                                                |
| `destination_type`, `destination_host`         | `gz_exhibitor_click`                | `session`, `film` ou `exhibitor_home` e o host do parceiro (nunca a URL completa)                                                                                |
| `page_location`, `page_referrer`, `page_title` | `gz_page_view`                      | URL limpa: só origem e caminho, sem `#`, sem query; as UTMs entram só no primeiro page view da visita                                                            |
| `utm_source` … `utm_id`                        | quando a visita veio de campanha    | UTMs da URL de entrada                                                                                                                                           |

Regras:

- **Objeto completo a cada evento.** Campos ausentes são omitidos do push. Nada é herdado do evento anterior: o GTM lê `gz` com a variável de camada versão 1, que não mescla pushes.
- **Campanha.** As UTMs são lidas na primeira página da visita e guardadas na memória. Com consentimento, ficam também no `sessionStorage`, para um recarregamento na mesma visita. Links internos nunca recebem UTMs novas. O GA4 atribui a visita pelas UTMs do `page_location` do primeiro page view. `utm_content` é o criativo do anúncio, que não se confunde com o `creative_id` da peça dentro da LP.
- **Consent Mode básico.** Sem aceite dos cookies de medição, nada vai para o `dataLayer`, nem em fila. No aceite, sai um único `gz_page_view` da tela atual, sem repetir o que aconteceu antes. Na revogação, os envios param e a campanha guardada é apagada.
- **Privacidade.** Nunca são enviados nome, e-mail, telefone, login, coordenadas, termos de busca nem dados de formulário. As URLs são limpas antes do envio. O GA4 não serve de base de cadastro.
- **Sem venda.** Nenhum `purchase`, valor ou bilheteria. "Clique para o exibidor" não é ingresso vendido.

## 2. Eventos

| Evento (GTM)         | GA4         | Quando                                                                                                                                       | Campos além do contexto                                                                                                 |
| -------------------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `gz_page_view`       | `page_view` | entrada ou troca entre vitrine, ficha e notícia, depois de a página renderizar (espera o novo `<title>`); filtro, modal ou âncora não contam | `page_location`, `page_referrer`, `page_title`                                                                          |
| `gz_sessions_view`   | igual       | programação carregada e visível, ou mudança de filtro concluída; nunca durante o carregamento; não se repete para a mesma consulta na tela   | `market_id`, `session_date`, `result_count`, `schedule_status` (`available`, `no_sessions`, `no_filter_match`, `error`) |
| `gz_showtime_select` | igual       | o clique no horário abriu a confirmação                                                                                                      | ids e atributos da sessão                                                                                               |
| `gz_exhibitor_click` | igual       | botão de saída válido da confirmação; uma vez por ação (clique duplo em menos de 1 s conta uma vez); não bloqueia a navegação                | ids da sessão, `destination_type`, `destination_host`                                                                   |
| `gz_creative_view`   | igual       | peça com pelo menos 50% visível por 1 s; uma vez por placement e criativo a cada page view                                                   | `placement_id`, `creative_id`, `film_id`                                                                                |
| `gz_creative_click`  | igual       | clique no CTA da peça (`data-gz-cta`)                                                                                                        | idem                                                                                                                    |
| `gz_trailer_open`    | igual       | trailer aberto; o player incorporado não informa início                                                                                      | `film_id`                                                                                                               |
| `gz_trailer_start`   | igual       | segunda etapa: só com sinal do player (YouTube IFrame API)                                                                                   | `film_id`                                                                                                               |

### Status da implementação no front

| Peça                                                                                                                                            | Onde                                                            |
| ----------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| Contrato, consentimento, UTMs, URL limpa, ambiente, repetições                                                                                  | `src/shared/lib/gz.ts`                                          |
| `gz_page_view` e criativos (observador por atributos)                                                                                           | `src/features/shell/components/GzTracker.tsx`                   |
| `gz_sessions_view`                                                                                                                              | `MovieProgram`, pelo hook `src/shared/lib/useGzSessionsView.ts` |
| `gz_showtime_select` e `gz_exhibitor_click`                                                                                                     | `SessionDialog`                                                 |
| `gz_trailer_open`                                                                                                                               | `TrailerDialog`                                                 |
| Criativo `film_hero` (`<filme>_campaign_art` ou `<filme>_default_art`), com CTAs Sessões e Trailer                                              | `MovieHero`                                                     |
| Criativo `studio_hero` no carrossel da vitrine (`<filme>_banner` ou `<filme>_theme_background`, um por slide), com CTAs Ver filme e Ver trailer | `DistributorPage`                                               |
| `gz_trailer_start`                                                                                                                              | segunda etapa                                                   |
| `track()` desligado nas rotas de estúdio                                                                                                        | `src/shared/lib/analytics.ts`                                   |

Regras de status de `gz_sessions_view`:

- **Erro da API:** `error`.
- **Praça escolhida sem sessões:** `no_sessions`, mesmo quando a ficha mostra as sessões da capital como alternativa, porque a consulta é sobre a praça.
- **Filtros sem resultado:** `no_filter_match`.
- **Caso contrário:** `available`, com `result_count` igual ao número de horários na tela.
- **Durante o carregamento:** nada é enviado.

Uma nova mudança de filtro envia de novo. Re-renderizar a mesma consulta não envia.

Ordem: os eventos de uma página saem depois do `gz_page_view` dela. O page view espera o título novo, e o que acontecer antes (programação renderizada, impressão) fica retido e sai logo em seguida. Se a pessoa sair da página antes disso, o retido é descartado.

Para marcar uma peça como criativo:

```tsx
<section data-gz-placement="studio_hero" data-gz-creative="doutor-destino-key-art" data-gz-film={film.id}>
  …
  <a data-gz-cta href={…}>Ver sessões</a>
</section>
```

## 3. GTM

O arquivo [`gtm-gz.json`](gtm-gz.json) (gerado por `gerar-gtm-gz.py`) traz o seguinte:

| Item                                      | O que faz                                                                                          |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `gz - objeto`                             | variável de camada **versão 1** com o objeto `gz` inteiro                                          |
| `gz - <campo>` (19)                       | JavaScript personalizado que lê só um campo permitido; o objeto nunca é enviado inteiro            |
| `gz - GA4 ID QA` / `gz - GA4 ID producao` | constantes com os IDs das duas propriedades                                                        |
| `gz - hosts de producao`                  | hosts de produção, separados por vírgula                                                           |
| `gz - GA4 ID`                             | escolhe a propriedade pelo `environment` **e** pelo host; se os dois não baterem, devolve `none`   |
| `gz - nome GA4`                           | `gz_page_view` vira `page_view`; os demais eventos seguem com o mesmo nome                         |
| `gz - CE gz_page_view`, `gz - CE eventos` | gatilhos Custom Event pelos nomes da seção 2                                                       |
| `gz - bloquear (ambiente x host)`         | exceção quando `gz - GA4 ID` é `none`: hit de QA nunca chega à produção, e vice-versa              |
| `gz - Tag do Google`                      | `send_page_view=false`; sem gatilho próprio, carregada por sequenciamento antes das tags de evento |
| `gz - GA4 page_view`, `gz - GA4 eventos`  | mapeamento explícito, campo a campo (9 e 18 parâmetros)                                            |

Todas as tags exigem `analytics_storage` (consentimento adicional). Assim, com recusa nada é enviado, nem pings sem cookie.

Passos:

1. Crie duas propriedades GA4: **Grozze estúdios QA** e **Grozze estúdios produção**. Em ambas, use o fuso São Paulo e a moeda BRL.
2. Em cada fluxo de dados web, abra _Medição otimizada_ e desligue estes itens:
   - "Mudanças no histórico do navegador" (dentro de Visualizações de página);
   - Cliques de saída;
   - Rolagens;
   - Pesquisa no site;
   - Formulários;
   - Vídeos.
3. No GTM (GTM-WZSJ4749), vá a _Administrador → Importar container_, escolha `gtm-gz.json`, um espaço de trabalho novo e **Mesclar → Renomear conflitantes**.
4. Preencha `gz - GA4 ID QA`, `gz - GA4 ID producao` e `gz - hosts de producao`.
5. Nas tags do site principal (`GA4 - Tag do Google` e as demais do container `docs/gtm/grozze-container.json`), adicione uma exceção para as páginas de estúdio: gatilho _Page Path corresponde a RegEx_ `^/distribuidora/[^/]+`. Assim nenhuma tag genérica (clique de saída automático, page view) soma com o contrato gz.
6. Para publicar em produção, o build de produção precisa de `NEXT_PUBLIC_GZ_ENV=prod`. Sem essa variável, tudo sai como `qa` e, no host de produção, é bloqueado pela exceção.

## 4. GA4

- **Dimensões personalizadas** (escopo de evento): `studio_id`, `page_type`, `market_id`, `schedule_status`, `placement_id` e `destination_type`.
- Origem, mídia e campanha usam as dimensões nativas.
- `film_id`, `cinema_id`, `showtime_id` e `creative_id` ficam só no BigQuery, por terem cardinalidade alta.
- **Evento principal:** `gz_exhibitor_click`, com o nome de negócio "Clique para o exibidor". Não marque como venda nem importe para o Google Ads.
- **BigQuery:** em _Administrador → Vinculações do BigQuery_, use exportação **diária**, com um conjunto para QA e outro para produção. Confira a primeira partição antes de publicar o painel. Não há dados retroativos nem tempo real.
- **Fuso do BI:** America/Sao_Paulo, o mesmo das propriedades. `event_date` da exportação já está nesse fuso.

## 5. Painel (BigQuery → BI)

Rode os arquivos de `bigquery/` em ordem, como consultas programadas diárias, depois que a partição do dia anterior fechar. Use um conjunto para QA e outro para produção. O painel lê **só produção**.

| Arquivo           | Tabela                       | Página do painel                                                                                                                                                                    |
| ----------------- | ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `1_eventos.sql`   | `eventos`                    | base: uma linha por evento gz, com a visita (`user_pseudo_id` + `ga_session_id`) e a campanha da visita                                                                             |
| `2_funil.sql`     | `funil`                      | 1, campanha: entradas, visitas que consultaram, escolheram e saíram; cada etapa uma vez por visita, em ordem; taxa de saída = visitas com saída após a entrada ÷ visitas de entrada |
| `3_criativos.sql` | `criativos`                  | 2, criativos: impressões visíveis, cliques e CTR (n/d sem impressão); peça interna separada do criativo de aquisição                                                                |
| `4_demanda.sql`   | `demanda`, `saidas_por_rede` | 3, demanda e oferta: consultas com resultado, sem programação, sem resultado após filtro e erros, cada um em sua coluna; saídas por rede quando houver volume                       |
| `5_cobertura.sql` | `cobertura`                  | monitoramento interno: eventos sem chave de visita (fora do funil) e fora do contrato                                                                                               |
| `6_acesso.sql`    | políticas de linha           | cada estúdio lê só o seu `studio_id`; a Vibezz vê tudo                                                                                                                              |

No painel:

- Mostre a data da última atualização (`atualizado_em`), o período e este aviso: _"Mede a navegação de quem aceitou cookies de medição, até a saída para o site do exibidor. Não mede ingressos vendidos."_
- Filtros: período, filme, praça (a escolhida para sessões), campanha, origem/mídia, dispositivo, criativo e rede.
- Compare campanhas em janelas de mesmo tamanho.
- Taxas sem denominador aparecem como **n/d**, nunca como 0.
- Volume bruto de cliques (`cliques_saida_brutos_dia_estudio`) e visitas com clique ficam em métricas separadas.
- **Acesso:** a autorização fica na fonte (políticas de linha). Clientes recebem só os agregados do próprio estúdio, sem acesso a `eventos`, à exportação nem à propriedade GA4.

## 6. Aceite

Faça os testes em GTM Preview e no GA4 DebugView da propriedade **QA**, no host de teste.

Roteiro principal: link com UTMs (`?utm_source=teste&utm_medium=cpc&utm_campaign=piloto&utm_id=123&utm_content=banner_a`) → vitrine → ficha → filtro com resultado → horário → saída. Confira:

- `page_view` com as UTMs só no primeiro hit;
- o segundo `page_view` sem UTMs e com `page_referrer` da vitrine;
- um `gz_sessions_view` com `available`;
- um `gz_showtime_select`;
- um `gz_exhibitor_click` com `destination_host` e sem URL.

Repita com estes casos:

| Caso                                | Esperado                                                                        |
| ----------------------------------- | ------------------------------------------------------------------------------- |
| recusa dos cookies                  | nenhum `gz_*` no `dataLayer`                                                    |
| aceite no meio da navegação         | um único `page_view` da tela atual                                              |
| revogação                           | nada depois dela                                                                |
| praça sem sessão                    | `no_sessions`, não `error`                                                      |
| filtro sem resultado                | `no_filter_match`                                                               |
| API fora do ar                      | `error`, sem zero durante o carregamento                                        |
| clique duplo na saída               | um `gz_exhibitor_click`                                                         |
| voltar do navegador                 | um `page_view` por página exibida; nada de reabrir confirmação contando de novo |
| destaque fora da tela ou só no HTML | nenhum `gz_creative_view`                                                       |
| host de teste                       | nada chega à propriedade de produção                                            |
| carga do evento                     | sem nome, e-mail, busca, coordenadas ou URL de parceiro                         |

Painel: concilie um lote de teste entre o DebugView e a partição exportada. Repita com contas de dois estúdios e confirme que cada uma só vê o seu `studio_id`.
