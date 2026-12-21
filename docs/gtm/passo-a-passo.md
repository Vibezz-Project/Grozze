# Instalar a medição da Grozze no Google Tag Manager

Container do site: **`GTM-WZSJ4749`** (já carregado pelo site, com Consent
Mode). O que falta é configurar, dentro do GTM, as tags que leem o dataLayer.
A lista dos eventos e parâmetros está em [`../datalayer.md`](../datalayer.md).

Há dois caminhos: **A. importar** o container pronto (5 minutos) ou
**B. montar à mão**. Os dois chegam no mesmo resultado.

---

## 0. Antes de começar

1. **Crie a propriedade GA4** (se ainda não existir): analytics.google.com →
   Admin → Criar → Propriedade → fuso `America/Sao_Paulo`, moeda `BRL`.
2. Crie um **fluxo de dados Web** com o domínio do site e copie o **ID da
   métrica** (`G-XXXXXXXXXX`).
3. No fluxo de dados → **Medição otimizada** → engrenagem:
   - _Visualizações de página_ → avançado → **desmarque** "Mudanças no
     histórico do navegador" (o site envia o próprio `page_view`; ligado,
     conta em dobro);
   - **desligue** "Pesquisa no site" (o site envia `search`), "Rolagens" (o
     site envia `scroll_depth` em 25/50/75/90%) e "Cliques de saída" (o site
     envia `click_outbound`).
4. Tenha acesso de **Publicar** no container `GTM-WZSJ4749`.

---

## A. Importar o container pronto (recomendado)

O arquivo [`grozze-container.json`](grozze-container.json) traz 4 tags,
6 acionadores e 72 variáveis.

1. tagmanager.google.com → container **GTM-WZSJ4749** → **Administrador** →
   **Importar container**.
2. Arquivo: `docs/gtm/grozze-container.json`.
3. Espaço de trabalho: **Novo** → nome `Medição Grozze`.
4. Opção de importação: **Mesclar** → **Renomear tags, acionadores e
   variáveis conflitantes** (nada do que já existe é apagado).
5. Confira o resumo (deve listar só itens novos) e **Confirmar**.
6. Em **Variáveis**, abra `GA4 - Measurement ID` e troque `G-XXXXXXXXXX` pelo
   ID copiado no passo 0.2. Salvar.
7. Se já existir uma tag GA4 antiga no container, **pause-a** para não medir
   em dobro.
8. Pule para o passo **C. Testar**.

> Se a importação recusar o arquivo (o formato de exportação do GTM muda de
> tempos em tempos), siga o caminho B: são os mesmos itens.

---

## B. Montar à mão

### B1. Variáveis

**Variáveis → Variáveis definidas pelo usuário → Nova**:

1. `GA4 - Measurement ID`: tipo **Constante**, valor `G-XXXXXXXXXX`.
2. Uma **Variável da camada de dados** (versão 2) para cada nome abaixo,
   chamada `DLV - <nome>` e lendo `<nome>`:

   - Página: `page_location`, `page_path`, `page_title`, `page_type`,
     `content_id`
   - Busca: `search_term`, `search_results`, `search_scope`
   - Filme: `movie_id`, `movie_title`, `movie_genre`, `movie_distributor`
   - Cinema e sessão: `cinema_id`, `cinema_name`, `cinema_network`, `city`,
     `uf`, `session_date`, `session_time`, `session_format`,
     `session_language`, `seller`, `outbound_url`
   - Outros: `video_id`, `content_type`, `method`, `lead_source`,
     `marketing_consent`, `consent_optional`, `cta`, `dialog_id`, `field`,
     `action`, `article_title`, `page_referrer`, `percent_scrolled`
   - Filtros: `filter_type`, `filter_value`, `filter_state`
   - Links: `nav_area`, `link_text`, `link_url`, `link_domain`, `link_area`
   - Erros: `error_type`, `error_context`, `error_status`, `error_message`
   - Listas e banners: `item_list_id`, `item_list_name`, `item_count`,
     `item_id`, `item_name`, `index`, `promotion_id`, `promotion_name`,
     `creative_name`, `creative_slot`
   - Usuário: `user_id`, `user_logged_in`, `user_role`, `user_city`,
     `user_uf`, `user_location_method`, `user_favorite_genres`,
     `user_language_preference`, `user_format_preference`,
     `user_favorite_movies_count`, `user_favorite_cinemas_count`,
     `user_favorite_movies`, `user_favorite_cinemas`

3. Em **Variáveis integradas → Configurar**, deixe marcada **Event**.

### B2. Acionadores

Todos do tipo **Evento personalizado**:

| Nome                    | Nome do evento                                                                                                                                                                                                                                                                                                                                                 | Regex   |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| `CE - page_view`        | `page_view`                                                                                                                                                                                                                                                                                                                                                    | não     |
| `CE - eventos Grozze`   | `^(search\|select_session\|ticket_click\|trailer_play\|favorite_add\|favorite_remove\|location_select\|login\|sign_up\|logout\|generate_lead\|cookie_consent\|share\|dialog_open\|filter_select\|nav_click\|click_outbound\|contact_click\|scroll_depth\|page_not_found\|app_error\|profile_update\|password_reset_request\|password_reset\|calendar_action)$` | **sim** |
| `CE - ecommerce Grozze` | `^(view_item_list\|select_item\|view_promotion\|select_promotion)$`                                                                                                                                                                                                                                                                                            | **sim** |
| `CE - ticket_click`     | `ticket_click`                                                                                                                                                                                                                                                                                                                                                 | não     |
| `CE - sign_up`          | `sign_up`                                                                                                                                                                                                                                                                                                                                                      | não     |
| `CE - generate_lead`    | `generate_lead`                                                                                                                                                                                                                                                                                                                                                | não     |

(Os três últimos servem para Google Ads, Meta etc. no passo D.)

> Na tabela as barras aparecem como `\|` por causa do Markdown. No GTM digite
> só `|`.

### B3. Tags

**1. `GA4 - Tag do Google`**

- Tipo **Tag do Google**, ID da tag `{{GA4 - Measurement ID}}`.
- Configurações → Parâmetros de configuração: `send_page_view` = `false`.
- Acionador: **Initialization - All Pages**.

**2. `GA4 - page_view`**

- Tipo **Google Analytics: evento do GA4**, ID `{{GA4 - Measurement ID}}`,
  nome do evento `page_view`.
- Parâmetros do evento: `user_id`, `page_location`, `page_title`,
  `page_type`, `content_id` → cada um `{{DLV - <nome>}}`.
- Propriedades do usuário (ver lista abaixo).
- Acionador: `CE - page_view`.

**3. `GA4 - eventos`**

- Mesmo tipo e ID; nome do evento **`{{Event}}`**.
- Parâmetros do evento: `user_id`, `page_type`, `search_term`,
  `search_results`, `search_scope`, `movie_id`, `movie_title`,
  `movie_genre`, `movie_distributor`, `cinema_id`, `cinema_name`,
  `cinema_network`, `city`, `uf`, `session_date`, `session_time`,
  `session_format`, `session_language`, `seller`, `outbound_url`,
  `video_id`, `content_type`, `method`, `lead_source`,
  `marketing_consent`, `consent_optional`, `page_path`, `page_referrer`,
  `dialog_id`, `filter_type`, `filter_value`, `filter_state`, `nav_area`,
  `link_text`, `link_url`, `link_domain`, `link_area`, `percent_scrolled`,
  `error_type`, `error_context`, `error_status`, `error_message`, `field`,
  `action`, `article_title`.
- Propriedades do usuário (ver lista abaixo).
- Acionador: `CE - eventos Grozze`.

> A tag lista mais de 25 parâmetros, mas cada evento só preenche os seus, e
> os vazios não são enviados. O maior, `ticket_click`, envia 17 (o GA4 aceita
> até 25 por evento).

**4. `GA4 - ecommerce (listas e banners)`**

- Mesmo tipo e ID; nome do evento `{{Event}}`.
- **Mais configurações → Comércio eletrônico → Enviar dados de comércio
  eletrônico**: marcado, origem **Camada de dados**.
- Parâmetros do evento: `user_id`, `page_type`, `item_list_id`,
  `item_list_name`, `item_count`, `item_id`, `item_name`, `index`,
  `content_type`,
  `promotion_id`, `promotion_name`, `creative_name`, `creative_slot`,
  `cta`.
- Propriedades do usuário (ver lista abaixo).
- Acionador: `CE - ecommerce Grozze`.

**Propriedades do usuário** (nas tags 2, 3 e 4): `user_logged_in`,
`user_role`, `user_city`, `user_uf`, `user_location_method`,
`user_favorite_genres`, `user_language_preference`,
`user_format_preference`, `user_favorite_movies_count`,
`user_favorite_cinemas_count` → cada uma `{{DLV - <nome>}}`.

### B4. Consentimento

As tags do Google já respeitam o Consent Mode do site, então não precisam de
configuração extra. Em **Administrador → Configurações do container**, ative
**"Ativar visão geral do consentimento"** para conferir.

---

## C. Testar

1. **Visualizar** (canto superior direito) → URL do site (ou
   `http://localhost:3000`) → **Connect**.
2. No site: aceite os cookies, navegue entre páginas, role a home até as
   listas, clique num filme de uma lista e no banner, abra um trailer, abra
   uma sessão e clique em "Comprar", salve um favorito e compartilhe um
   filme.
3. No Tag Assistant, para cada evento na coluna da esquerda:
   - **Tags**: a tag certa disparou (`page_view` → `GA4 - page_view`,
     `ticket_click` → `GA4 - eventos`, `select_item` → `GA4 - ecommerce...`);
   - **Camada de dados**: os valores estão certos e não sobra nenhum
     parâmetro do evento anterior.
4. No GA4: **Admin → DebugView**, os eventos chegam em segundos com os
   parâmetros.
5. Recuse os cookies numa janela anônima: os eventos continuam no dataLayer,
   e as tags do Google mandam só pings sem cookie (_Consent_ = denied).

---

## D. Publicar

1. **Enviar** → nome da versão `Medição Grozze v1` → descrição com o que
   entrou → **Publicar**.
2. A medição passa a valer na hora, sem deploy do site.

---

## E. Configurar o GA4 (depois de publicar)

1. **Admin → Definições personalizadas → Criar dimensão personalizada**:
   - Escopo **Evento**: `page_type`, `content_id`, `movie_title`,
     `movie_genre`, `movie_distributor`, `cinema_name`, `cinema_network`,
     `city`, `session_format`, `session_language`, `seller`, `lead_source`,
     `content_type`, `method`, `search_scope`, `cta`, `dialog_id`,
     `filter_type`, `filter_value`, `nav_area`, `link_domain`,
     `error_type`, `error_context`, `field`.
   - **Métrica** de evento: `percent_scrolled` (unidade Padrão).
   - Escopo **Usuário**: `user_logged_in`, `user_role`, `user_city`,
     `user_uf`, `user_location_method`, `user_favorite_genres`,
     `user_language_preference`, `user_format_preference`.
   - **Métricas personalizadas** (escopo Usuário, unidade Padrão):
     `user_favorite_movies_count`, `user_favorite_cinemas_count`.
2. **Admin → Eventos-chave → Novo evento-chave**: `ticket_click`
   (principal), `sign_up`, `generate_lead`.
3. **Admin → Coleta de dados → Google Signals** e **Admin → Identidade do
   relatório → Combinada** (usa o `user_id` para juntar aparelhos).
4. **Admin → Filtros de dados**: filtro de tráfego interno, e em
   **Explorar** exclua `user_role = admin` para tirar a equipe dos números.
5. **Admin → Retenção de dados**: 14 meses.

Relatórios úteis:

- **Monetização → Promoções**: cliques e visualizações por slide do banner.
- **Monetização → Compras de comércio eletrônico** com dimensão _Nome da
  lista de itens_: quais listas da home levam a cliques e em qual posição.
- **Explorar → Funil**: `page_view` (movie) → `select_session` →
  `ticket_click`.
- **Explorar → Forma livre** com `app_error` × `error_context`: o que mais
  falha para o visitante (catálogo fora do ar, login recusado...).
- `filter_select` × `filter_type`/`filter_value`: quais filtros as pessoas
  usam (formato, idioma, data, status).
- `page_not_found` × `page_referrer`: links quebrados vindos de fora.

---

## F. Outras plataformas (opcional)

Com os acionadores do passo B2:

| Grozze          | Meta Pixel             | Google Ads                    | TikTok                 |
| --------------- | ---------------------- | ----------------------------- | ---------------------- |
| `ticket_click`  | `InitiateCheckout`     | conversão "Clique em comprar" | `InitiateCheckout`     |
| `sign_up`       | `CompleteRegistration` | conversão                     | `CompleteRegistration` |
| `generate_lead` | `Lead`                 | conversão                     | `SubmitForm`           |
| `trailer_play`  | `ViewContent`          | –                             | `ViewContent`          |
| `search`        | `Search`               | –                             | `Search`               |

Tags de terceiros (Meta, TikTok) **não** seguem o Consent Mode sozinhas: em
cada uma, **Configurações avançadas → Configurações de consentimento → Exigir
consentimento adicional → `ad_storage`**.

---

## Problemas comuns

| Sintoma                              | Causa provável                                                                            |
| ------------------------------------ | ----------------------------------------------------------------------------------------- |
| Page views em dobro                  | "Mudanças no histórico do navegador" ligado no GA4, ou `send_page_view` não ficou `false` |
| Nenhum evento chega no GA4           | ID errado em `GA4 - Measurement ID`, ou versão não publicada                              |
| Parâmetro não aparece nos relatórios | falta criar a dimensão personalizada (passo E1); leva até 24 h                            |
| `{{Event}}` vazio                    | variável integrada **Event** desmarcada                                                   |
| Itens de ecommerce vazios            | "Enviar dados de comércio eletrônico" desmarcado na tag 4                                 |
| Nada mede com cookies recusados      | é o esperado: Consent Mode envia só pings sem cookie                                      |
