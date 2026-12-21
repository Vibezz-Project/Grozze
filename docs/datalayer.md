# dataLayer da Grozze (Google Tag Manager)

O site envia eventos ao `window.dataLayer`, e o GTM (`GTM-WZSJ4749`, ou
`NEXT_PUBLIC_GTM_ID`) os transforma em tags: GA4, Meta Pixel, Google Ads etc.
O código **não** carrega GA4 nem pixels diretamente. Tudo é configurado no
container.

- Função de envio: `track(event, params)` em `src/shared/lib/analytics.ts`
- Page views: `src/features/shell/components/PageViewTracker.tsx`
- Bootstrap do GTM e Consent Mode: `gtmBootstrapScript()` no mesmo
  `analytics.ts`, carregado em `src/app/layout.tsx`

## Regras

1. **Sem dados pessoais.** Nome, e-mail e telefone nunca vão para o dataLayer.
   O usuário é identificado só pelo `user_id` interno.
   Para leads, vai só a origem (`lead_source`).
2. **Sem vazamento entre eventos.** O GTM junta todos os pushes num único modelo
   de dados. `track()` zera (`undefined`) as chaves do evento anterior que não
   estão no novo, então um `movie_id` antigo não aparece numa busca.
3. **Valores vazios ficam de fora** (`''`, `null`, `undefined`).
4. **Consentimento.** Os eventos sempre vão para o dataLayer. Quem decide se mede
   é o Consent Mode: até o visitante aceitar os cookies opcionais,
   `analytics_storage`/`ad_storage` ficam `denied`, e as tags do Google mandam
   apenas pings sem cookie. Tags de terceiros (Meta, TikTok...) precisam de
   **"Configurações de consentimento → Exigir consentimento adicional:
   `ad_storage`"** no GTM.
5. Para criar um evento novo, acrescente o nome em `AnalyticsEvent` (o TypeScript
   recusa nomes fora da lista) e documente aqui.

## Contexto do usuário (vai em **todos** os eventos)

Montado em `src/features/shell/components/AnalyticsBridge.tsx` a cada evento,
então reflete o estado do momento (ex.: o favorito recém-salvo já entra na
lista). Campos vazios ficam de fora; deslogado, só vão `user_logged_in` e a
localização.

| Parâmetro                     | Exemplo                  | Observação                                                 |
| ----------------------------- | ------------------------ | ---------------------------------------------------------- |
| `page_type`                   | `movie`                  | seção da página onde o evento aconteceu                    |
| `user_id`                     | `8f1c2a...`              | id interno da API Grozze. **Nunca** o e-mail               |
| `user_logged_in`              | `true`                   |                                                            |
| `user_role`                   | `user` / `admin`         | útil para excluir a equipe dos relatórios                  |
| `user_city` / `user_uf`       | `São Paulo` / `SP`       | cidade escolhida, detectada pelo IP ou pela geolocalização |
| `user_location_method`        | `manual` / `geolocation` |                                                            |
| `user_favorite_genres`        | `Drama,Terror`           | gêneros escolhidos no cadastro/perfil                      |
| `user_language_preference`    | `Legendado`              | ausente se "Todos"                                         |
| `user_format_preference`      | `IMAX`                   | ausente se "Todos"                                         |
| `user_favorite_movies`        | `23628,23701`            | ids dos filmes favoritados                                 |
| `user_favorite_movies_count`  | `2`                      |                                                            |
| `user_favorite_cinemas`       | `1234,987`               | ids dos cinemas favoritados                                |
| `user_favorite_cinemas_count` | `2`                      |                                                            |

> No GA4 o contexto vai como **propriedade do usuário** (não como parâmetro
> de evento), porque cada evento aceita no máximo 25 parâmetros. Só o
> `user_id` segue em todo evento. Propriedades do usuário aceitam até 36
> caracteres: gêneros demais chegam cortados. As listas de ids
> (`user_favorite_movies`, `user_favorite_cinemas`) não vão para o GA4; use
> os `_count` e leve as listas a destinos sem esse limite (BigQuery, CRM,
> Meta CAPI).

## Eventos

| Evento                                      | Quando                                                                                                                             | Parâmetros                                                                                                                                                                       |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `page_view`                                 | Primeira carga e **toda navegação** no cliente (o site vira SPA depois da 1ª página)                                               | `page_location`, `page_path`, `page_title`, `page_type`, `content_id`                                                                                                            |
| `search`                                    | Busca do topo, 1 s depois de parar de digitar (mín. 2 letras)                                                                      | `search_term`, `search_results`, `search_scope` (`site` ou slug da distribuidora)                                                                                                |
| `select_session`                            | Abriu a confirmação de uma sessão                                                                                                  | ver **parâmetros de sessão**                                                                                                                                                     |
| `ticket_click` ⭐                           | Clicou em "Comprar" (saída para o site de venda)                                                                                   | **parâmetros de sessão** + `outbound_url` + `purchase_link` (`session`: o link abre a sessão; `exhibitor_site`: abre o site do exibidor, onde a pessoa escolhe a sessão de novo) |
| `trailer_play`                              | Abriu um trailer                                                                                                                   | `movie_id`, `movie_title`, `video_id`                                                                                                                                            |
| `favorite_add` / `favorite_remove`          | Salvou ou removeu um favorito                                                                                                      | `content_type` (`movie`/`cinema`), `content_id` + filme: `movie_title`, `movie_genre`, `movie_distributor`; cinema: `cinema_name`, `cinema_network`, `city`, `uf`                |
| `location_select`                           | Escolheu cidade ou permitiu geolocalização                                                                                         | `method` (`manual`/`geolocation`), `city`, `uf`                                                                                                                                  |
| `login` / `sign_up`                         | Entrou ou criou conta                                                                                                              | `method` (`email`)                                                                                                                                                               |
| `logout`                                    | Saiu da conta                                                                                                                      | –                                                                                                                                                                                |
| `generate_lead`                             | Newsletter, contato ou cadastro enviados                                                                                           | `lead_source` (`Newsletter`, `Contato`, `Cadastro`...), `marketing_consent`                                                                                                      |
| `cookie_consent`                            | Aceitou ou recusou cookies opcionais                                                                                               | `consent_optional` (`granted`/`denied`)                                                                                                                                          |
| `view_item_list` 🛒                         | Uma lista de filmes ficou ao menos metade na tela (1x por lista e página)                                                          | `item_list_id`, `item_list_name`, `item_count` + `ecommerce.items` (até 20)                                                                                                      |
| `select_item` 🛒                            | Clicou num filme de uma lista, ou num cinema favorito da home                                                                      | `item_list_id`, `item_list_name`, `item_id`, `item_name`, `index` (posição, de 0) + `ecommerce.items`                                                                            |
| `view_promotion` 🛒                         | Um slide do banner da home apareceu (1x por slide e visita)                                                                        | `promotion_id` (id do filme), `promotion_name`, `creative_name` (`home_hero`), `creative_slot` (posição, de 1) + `ecommerce.items`                                               |
| `select_promotion` 🛒                       | Clicou no banner                                                                                                                   | os de `view_promotion` + `cta` (`title`, `buy`, `trailer`)                                                                                                                       |
| `share`                                     | Compartilhou um filme, cinema ou notícia                                                                                           | `method` (`native` = menu do celular, `copy_link`), `content_type` (`movie`/`cinema`/`article`), `item_id` + título/gênero, cinema/rede/cidade ou `article_title`                |
| `dialog_open`                               | Abriu qualquer janela (busca, localização, preços, menu, login, sessão, trailer, cookies...)                                       | `dialog_id` (`search`, `location`, `prices`, `menu`, `auth`, `session`, `trailer`, `now`, `consent`...), `content_id`                                                            |
| `filter_select`                             | Escolheu um filtro: status do catálogo, ano/mês de Em breve, data, experiência, idioma e cinema das sessões, filtros do calendário | `filter_type` (`status`, `year`, `month`, `date`, `tech`, `lang`, `cinema`, `calendar_filter`), `filter_value`, `filter_state` (`on`/`off`)                                      |
| `search` (páginas)                          | Busca do catálogo, de cinemas e do calendário, 1 s depois de parar de digitar                                                      | `search_term`, `search_scope` (`catalog`, `cinemas`, `calendar`)                                                                                                                 |
| `nav_click`                                 | Link do topo, rodapé, menu ou barra inferior                                                                                       | `nav_area` (`header`, `footer`, `menu`, `bottom_nav`), `link_text`, `link_url`                                                                                                   |
| `click_outbound`                            | Link para outro site (site do cinema, redes sociais, links das notícias...)                                                        | `link_url`, `link_domain`, `link_text`, `link_area`                                                                                                                              |
| `contact_click`                             | Link de telefone ou e-mail                                                                                                         | `method` (`phone`/`email`), `link_text`                                                                                                                                          |
| `scroll_depth`                              | Rolou 25, 50, 75 e 90% da página (páginas mais altas que 1,5 tela)                                                                 | `percent_scrolled`                                                                                                                                                               |
| `page_not_found`                            | Endereço inexistente, ou filme/cinema/notícia que saiu do catálogo                                                                 | `page_path`, `page_referrer`                                                                                                                                                     |
| `app_error`                                 | Algo falhou para o visitante: dados que não carregaram, formulário recusado                                                        | `error_type` (`load`/`form`), `error_context` (ex.: `catalog`, `login`, `lead`), `error_status` (HTTP), `error_message` (sem e-mails)                                            |
| `profile_update`                            | Salvou dados da conta                                                                                                              | `field` (`preferences`, `name`, `avatar`, `password`, `sessions`)                                                                                                                |
| `password_reset_request` / `password_reset` | Pediu link de nova senha / criou a nova senha                                                                                      | –                                                                                                                                                                                |
| `calendar_action`                           | Calendário de estreias: "Semana atual" ou exportar planilha                                                                        | `action` (`this_week`, `export_csv`)                                                                                                                                             |

🛒 = evento de ecommerce do GA4: além dos parâmetros, leva o objeto
`ecommerce` com `items` (`item_id`, `item_name`, `item_category` = gênero ou
rede, `item_category2` = `movie`/`cinema`, `item_brand` = distribuidora ou
cidade, `item_list_id`, `item_list_name`, `index`). Antes de cada um, o site
envia `{ ecommerce: null }`, como o Google recomenda.

**Listas (`item_list_id`)**:

| Onde                    | `item_list_id`                                                                                                              |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Home                    | `nearby` (Perto de você), `presale`, `top10`, `lastchance`, `future` (O que vem aí), `home_favorite_cinemas`, `news_latest` |
| Filmes em cartaz        | `catalog`                                                                                                                   |
| Em breve                | `coming_soon`                                                                                                               |
| Cinemas                 | `cinemas`, ou `cinema_search` durante uma busca                                                                             |
| Página do cinema        | `cinema_program` (filmes em cartaz no cinema)                                                                               |
| Notícias                | `news`; notícias de distribuidora: `news_{slug}`                                                                            |
| Busca do topo           | `search_results` (só `select_item`, sem `view_item_list` a cada letra)                                                      |
| Minha Grozze            | `account_favorite_movies`, `account_favorite_cinemas`                                                                       |
| Outras listas de filmes | id do `MovieSection` ou o título sem acentos (ex.: `filmes-relacionados`)                                                   |

## Atributos: medir um componente novo sem escrever código de evento

O `InteractionTracker` (`src/features/shell/components/`) escuta o site todo
e lê atributos `data-*` do HTML:

| Atributo                                                                                    | Onde                                                   | Gera                                                                                                                           |
| ------------------------------------------------------------------------------------------- | ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| `data-list-id`, `data-list-name`                                                            | contêiner de uma lista                                 | `view_item_list` quando ao menos metade dela (ou 40% da tela) aparece, e de novo se os itens mudarem (filtro, "carregar mais") |
| `data-list-view="off"`                                                                      | junto do anterior                                      | só `select_item`, sem `view_item_list`                                                                                         |
| `data-item-id`, `data-item-name`, `data-item-type`, `data-item-category`, `data-item-brand` | cada card                                              | itens do ecommerce; clique num link do card → `select_item` com a posição                                                      |
| `data-filter-group="tipo"`                                                                  | em volta de botões com `aria-pressed` ou de `<select>` | `filter_select` (o valor é `data-filter-value` ou o texto do botão; num select, `data-filter-type` substitui o tipo)           |
| `data-track-search="escopo"`                                                                | campo de texto                                         | `search` 1 s depois de parar de digitar                                                                                        |
| `data-track="evento"` + `data-track-<param>`                                                | qualquer elemento clicável                             | o evento com os parâmetros (ex.: `data-track-action="export_csv"` → `action`)                                                  |
| `data-nav-area="nome"`                                                                      | área de navegação                                      | `nav_area` dos links internos dentro dela                                                                                      |

`MovieCard`, `CinemaCard` e `NewsCard` já vêm com os `data-item-*`: basta pôr
`data-list-id` no contêiner. Um evento novo em `data-track` também precisa
entrar em `AnalyticsEvent` e no acionador do GTM.

Também são automáticos, sem atributo: links externos (`click_outbound`),
`tel:`/`mailto:` (`contact_click`), links do `<header>`, `<footer>` e `<nav>`
(`nav_click`), profundidade de rolagem, abertura de janelas (`openDialog` da
store) e erros e sucessos de formulários (`meta.analytics` das mutações, lido
no `QueryProvider`).

**Parâmetros de sessão:** `movie_id`, `movie_title`, `movie_genre`,
`movie_distributor`, `cinema_id`, `cinema_name`, `cinema_network`, `city`,
`uf`, `session_date` (AAAA-MM-DD), `session_time`, `session_format`
(IMAX, 3D...), `session_language` (Dublado, Legendado), `seller`.

**`page_type`:** `home`, `movie`, `movie_list`, `cinema`, `cinema_list`,
`article`, `article_list`, `coming_soon`, `release_calendar`, `distributor`,
`account`, `auth`, `admin`, `content` (institucionais). Em `movie`, `cinema`,
`article` e `distributor`, `content_id` é o id ou slug da página.

Exemplo de push (`ticket_click`):

```js
{
  event: 'ticket_click',
  movie_id: '23628',
  movie_title: '100 Dias',
  movie_genre: 'Drama',
  movie_distributor: 'Paris Filmes',
  cinema_id: '1234',
  cinema_name: 'Cinemark Eldorado',
  cinema_network: 'Cinemark',
  city: 'São Paulo',
  uf: 'SP',
  session_date: '2026-12-22',
  session_time: '19:30',
  session_format: '2D',
  session_language: 'Legendado',
  seller: 'Ingresso.com',
  outbound_url: 'https://www.ingresso.com/...?utm_source=grozze&utm_medium=referral&utm_campaign=sessao&utm_content=23628',
  purchase_link: 'session'
}
```

## Links de compra com UTM

Todo link "Comprar" sai com `utm_source=grozze`, `utm_medium=referral`,
`utm_campaign=sessao` e `utm_content={id do filme}` (`withUtm()` em
`analytics.ts`; UTMs que o link já tiver são mantidas). Com isso:

- o parceiro de venda vê no analytics dele quantas vendas vieram da Grozze;
- se ele aceitar enviar de volta um relatório ou um postback por venda, dá
  para importar a receita no GA4 (Admin → Importação de dados) e cruzar com
  `ticket_click`.

Quando o mesmo link de compra serve a várias sessões do cinema (ele abre a
página do cinema no site do exibidor, não a sessão), a confirmação de sessão
avisa antes do clique, o botão vira "Ir para o site da…" e o evento leva
`purchase_link: 'exhibitor_site'`.

Se algum parceiro recusar parâmetros extras no link, crie em `withUtm` uma
exceção para o host dele (hoje não existe nenhuma).

---

## Configuração no GTM

Passo a passo completo em [`gtm/passo-a-passo.md`](gtm/passo-a-passo.md), com
um container pronto para importar em
[`gtm/grozze-container.json`](gtm/grozze-container.json).

No console do navegador, `dataLayer.filter(e => e.event)` lista o que foi
enviado.

---

## Pendências

- A seção "Dados armazenados" da política de privacidade ainda diz que não há
  cadastro em servidor, o que não vale mais desde a API de contas. Revisar o
  texto (decisão jurídica, fora do escopo do dataLayer).
