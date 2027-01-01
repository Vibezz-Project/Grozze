# Meta tags e SEO da Grozze

Guia do que o site publica no `<head>` (e em arquivos como `robots.txt`,
`sitemap.xml` e `manifest.webmanifest`), por que, e onde está no código.
Tudo usa a Metadata API do Next.js (App Router): nada de `<meta>` escrito à mão.

> Status: ✅ implementado · ⚙️ implementado, depende de variável de ambiente ·
> 💡 sugestão para o futuro

---

## 1. Onde fica cada coisa

| O quê                                                                                     | Arquivo                                                                               |
| ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Constantes da marca, helpers (`pageMetadata`, `ogImage`, `breadcrumbJsonLd`, `faqJsonLd`) | `src/shared/lib/seo.ts`                                                               |
| Metadata padrão do site e `viewport`                                                      | `src/app/layout.tsx`                                                                  |
| Página de filme (OG `video.movie`, JSON-LD `Movie`)                                       | `src/entities/movie/seo.ts`                                                           |
| Página de cinema (JSON-LD `MovieTheater`)                                                 | `src/entities/cinema/seo.ts`                                                          |
| Notícia (OG `article`, JSON-LD `NewsArticle`)                                             | `src/entities/news/seo.ts`                                                            |
| Imagem de compartilhamento 1200×630                                                       | `src/app/og/route.tsx`                                                                |
| Ícones                                                                                    | `src/app/favicon.ico`, `src/app/icon.png`, `src/app/apple-icon.png`, `public/icons/*` |
| Manifest (PWA / "adicionar à tela inicial")                                               | `src/app/manifest.ts`                                                                 |
| `robots.txt` / `sitemap.xml`                                                              | `src/app/robots.ts`, `src/app/sitemap.ts`                                             |
| JSON-LD (componente)                                                                      | `src/shared/ui/JsonLd.tsx`                                                            |

Para uma página nova, use sempre `pageMetadata({ title, path, description, ... })`
(ou `privatePage(title, path)` para páginas fora da busca).

---

## 2. Tags globais (todas as páginas)

| Tag                                                               | Valor                                                                                                                       | Status |
| ----------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ------ |
| `<html lang>`                                                     | `pt-BR`                                                                                                                     | ✅     |
| `<meta charset>`                                                  | `utf-8` (Next)                                                                                                              | ✅     |
| `<meta name="viewport">`                                          | `width=device-width, initial-scale=1`                                                                                       | ✅     |
| `<meta name="theme-color">`                                       | `#050807` (fundo da marca: barra do navegador no celular)                                                                   | ✅     |
| `<meta name="color-scheme">`                                      | `dark` (scrollbars e campos nativos escuros)                                                                                | ✅     |
| `<title>`                                                         | template `%s · Grozze`; home: `Grozze · Filmes em cartaz, cinemas e sessões`                                                | ✅     |
| `<meta name="description">`                                       | por página; padrão `SITE_DESCRIPTION`                                                                                       | ✅     |
| `<meta name="application-name">`                                  | `Grozze`                                                                                                                    | ✅     |
| `<meta name="keywords">`                                          | lista `SITE_KEYWORDS` + termos da página                                                                                    | ✅     |
| `<meta name="author">` / `creator` / `publisher`                  | `Grozze`                                                                                                                    | ✅     |
| `<meta name="category">`                                          | `entertainment`                                                                                                             | ✅     |
| `<meta name="referrer">`                                          | `strict-origin-when-cross-origin`                                                                                           | ✅     |
| `<meta name="robots">`                                            | `index, follow`                                                                                                             | ✅     |
| `<meta name="googlebot">`                                         | `index, follow, max-video-preview:-1, max-image-preview:large, max-snippet:-1` (permite prévias grandes no Google/Discover) | ✅     |
| `<meta name="format-detection">`                                  | `telephone=no, address=no, email=no` (iOS não transforma texto em link)                                                     | ✅     |
| `<meta name="mobile-web-app-capable">` + `apple-mobile-web-app-*` | título `Grozze`, status bar `black-translucent`                                                                             | ✅     |
| `<meta name="msapplication-TileColor">`                           | `#050807`                                                                                                                   | ✅     |
| `<meta name="google-site-verification">`                          | `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`                                                                                      | ⚙️     |
| `<meta name="msvalidate.01">` (Bing)                              | `NEXT_PUBLIC_BING_SITE_VERIFICATION`                                                                                        | ⚙️     |
| `<meta property="fb:app_id">`                                     | `NEXT_PUBLIC_FACEBOOK_APP_ID`                                                                                               | ⚙️     |
| `<meta name="twitter:site">` / `twitter:creator`                  | `NEXT_PUBLIC_TWITTER_HANDLE`                                                                                                | ⚙️     |
| `<link rel="preconnect">` para a API                              | origem de `GROZZE_API_URL`                                                                                                  | ✅     |

> Sobre `keywords`: o Google ignora essa tag para ranqueamento. Ela é barata e
> ainda é lida por Bing, Yandex e buscas internas, por isso ficou, mas não vale
> gastar tempo afinando-a.

### Ícones

| Tag                                                | Arquivo                                                              | Uso                                    |
| -------------------------------------------------- | -------------------------------------------------------------------- | -------------------------------------- |
| `<link rel="icon" sizes="any">`                    | `src/app/favicon.ico` (16 + 32 px)                                   | aba do navegador, legado               |
| `<link rel="icon" type="image/png" sizes="96x96">` | `src/app/icon.png`                                                   | aba, resultados do Google (mín. 48 px) |
| `<link rel="apple-touch-icon" sizes="180x180">`    | `src/app/apple-icon.png`                                             | tela inicial do iPhone/iPad            |
| manifest `icons`                                   | `public/icons/icon-192.png`, `icon-512.png`, `icon-maskable-512.png` | Android / instalação PWA               |

Foram gerados a partir de `public/g.png` sobre o fundo `#050807`. Se o logo
mudar, gere de novo com o mesmo tamanho e margens (o maskable usa a marca em
~46% da altura, dentro da zona segura de 80%).

### Manifest (`/manifest.webmanifest`)

`name`, `short_name`, `description`, `lang: pt-BR`, `start_url` e `scope` `/`,
`display: standalone`, `orientation: portrait`, cores da marca, ícones `any` e
`maskable`, categorias `entertainment`/`lifestyle` e atalhos (Filmes em cartaz,
Cinemas, Em breve) no toque longo do ícone. ✅

---

## 3. Open Graph e Twitter (prévias em WhatsApp, Instagram, Facebook, X, LinkedIn, Slack...)

| Tag                                                                                      | Valor                                                                                   | Status |
| ---------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | ------ |
| `og:site_name`                                                                           | `Grozze`                                                                                | ✅     |
| `og:locale`                                                                              | `pt_BR`                                                                                 | ✅     |
| `og:type`                                                                                | `website`, `article` (notícias) ou `video.movie` (filmes)                               | ✅     |
| `og:title` / `og:description` / `og:url`                                                 | por página (url = canonical)                                                            | ✅     |
| `og:image` + `:width` `:height` `:type` `:alt`                                           | card `/og/?title=&subtitle=&image=` 1200×630 JPEG (~100 KB, cabe no limite do WhatsApp) | ✅     |
| `twitter:card`                                                                           | `summary_large_image`                                                                   | ✅     |
| `twitter:title` / `description` / `image`                                                | iguais ao OG                                                                            | ✅     |
| `article:published_time` / `modified_time` / `author`                                    | notícias                                                                                | ✅     |
| `video:actor` / `video:director` / `video:duration` / `video:release_date` / `video:tag` | filmes (elenco até 10 nomes, duração em segundos, gêneros como tag)                     | ✅     |
| `og:video` (+ `secure_url`, `type`, `width`, `height`)                                   | embed do trailer no YouTube, quando há trailer                                          | ✅     |

Por que o card próprio em vez do pôster direto: as imagens do catálogo têm
~1 MB e vêm como `binary/octet-stream`, que WhatsApp e Facebook descartam.

---

## 4. Canonical e indexação

- Toda página pública tem `<link rel="canonical">` absoluto com barra final
  (`trailingSlash: true`), via `pageMetadata`. ✅
- Cópias de filme/notícia dentro de `/distribuidora/[slug]/...` apontam o
  canonical para `/filme/{id}` e `/noticia/{slug}` (sem conteúdo duplicado). ✅
- Filme/cinema/notícia inexistente → `noindex`. ✅
- Páginas privadas (`/entrar`, `/cadastro`, `/minha-grozze`, `/admin`,
  `/esqueci-senha`) → `robots: noindex, follow` + `googlebot: noindex`;
  `/redefinir-senha` → `noindex, nofollow` (o link carrega o token). ✅
- O layout raiz **não** define canonical nem `og:url`: se definisse, páginas sem
  canonical próprio (ex.: 404) herdariam o da home.
- `robots.txt` bloqueia as áreas privadas e aponta o sitemap. ✅
- `sitemap.xml`: páginas fixas, todos os filmes (com pôster como
  `image:image`), cinemas, notícias (com `lastmod` e capa) e distribuidoras
  ativas; refeito a cada hora. ✅

---

## 5. Dados estruturados (JSON-LD / schema.org)

| Página            | Tipos                                                                                                                                                                                      | Status           |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------- |
| Home              | `Organization` (logo com tamanho, descrição, `sameAs` de `NEXT_PUBLIC_SOCIAL_PROFILES`) + `WebSite`                                                                                        | ✅ / ⚙️ `sameAs` |
| `/filme/{id}`     | `Movie` (título, título original, pôster, sinopse, estreia, gêneros, país, duração ISO, classificação, diretor, elenco, trailer `VideoObject`) + `BreadcrumbList` Início › Filmes › título | ✅               |
| `/cinema/{id}`    | `MovieTheater` (endereço, geo, telefone, salas, site) + `BreadcrumbList` Início › Cinemas › nome                                                                                           | ✅               |
| `/noticia/{slug}` | `NewsArticle` (headline, imagem, datas, autor, publisher com logo) + `BreadcrumbList` Início › Notícias › título                                                                           | ✅               |
| `/faq`            | `FAQPage` com todas as perguntas                                                                                                                                                           | ✅               |

Validar em <https://search.google.com/test/rich-results> e
<https://validator.schema.org/> depois do deploy.

---

## 6. Google Analytics, Tag Manager e Search Console

- **GA4 não usa meta tag.** Ele é carregado por script. O site já inclui o
  Google Tag Manager com Consent Mode (`src/app/layout.tsx` e
  `src/shared/lib/analytics.ts`): a medição fica negada até o visitante aceitar
  os cookies opcionais. A tag do GA4 (ID `G-XXXXXXX`) deve ser configurada
  **dentro do container do GTM**, não no código. Não adicione um `gtag.js`
  separado, porque isso duplicaria os eventos e pularia o consentimento.
- **Search Console** é a única meta tag do Google que faz sentido aqui:
  `google-site-verification`, preenchida por
  `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`. ⚙️ Outra opção é verificar o domínio
  por DNS ou pelo próprio GA/GTM, o que dispensa a meta tag.

---

Os eventos enviados ao GTM e a configuração do container estão em
[`datalayer.md`](datalayer.md).

---

## 7. Antes de publicar (checklist)

1. Conferir o endereço público: o padrão do código é `https://grozze.com`, o
   domínio oficial. Canonicals, OG e sitemap saem dele. Se o build definir
   `NEXT_PUBLIC_SITE_URL`, esse valor vence, então ele precisa ser o mesmo.
2. Verificar o domínio no Google Search Console e no Bing Webmaster Tools e
   colocar os códigos em `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` e
   `NEXT_PUBLIC_BING_SITE_VERIFICATION`; enviar `/sitemap.xml` nos dois.
3. Preencher `NEXT_PUBLIC_TWITTER_HANDLE` e `NEXT_PUBLIC_SOCIAL_PROFILES`
   quando os perfis da marca existirem.
4. Testar prévias: Facebook Sharing Debugger, LinkedIn Post Inspector,
   <https://cards-dev.twitter.com/validator> (ou só colar o link no X) e
   enviar um link no WhatsApp.
5. Lighthouse → aba SEO e "Installable" do PWA.

---

## 8. Sugestões para o futuro 💡

- **Sessões como `ScreeningEvent`**: na página do filme/cinema, listar as
  próximas sessões em JSON-LD (`ScreeningEvent` com `location` = `MovieTheater`,
  `startDate`, `videoFormat` = IMAX/3D, `inLanguage` dublado/legendado e
  `offers.url` = link de compra). Hoje os horários só carregam no cliente; para
  isso valer, precisariam ser buscados no servidor (como já é feito com o filme).
- **`aggregateRating` no `Movie`**: só se a Grozze tiver avaliações próprias. A
  nota do IMDb **não** pode ir aí (o Google pune rating de terceiros).
- **Distribuidora**: JSON-LD `Organization` com logo e site, mais
  `BreadcrumbList`.
- **Listas** (`/filmes`, `/em-breve`, `/cinemas`): `ItemList` com os itens
  da página, se forem renderizados no servidor.
- **Páginas por cidade** (ex.: `/cinemas/sao-paulo`): o site já detecta a
  cidade pelo IP; URLs indexáveis por cidade ("cinemas em São Paulo",
  "programação de cinema em Curitiba") são as buscas locais de maior volume.
- **`hreflang`**: só se houver versão em outro idioma (`alternates.languages`).
- **IndexNow** (Bing/Yandex): avisar na hora quando um filme ou notícia for
  publicado pelo CMS.
- **Splash screens do iOS** (`appleWebApp.startupImage`): opcional, só se a
  instalação como app for incentivada.
- **Imagem OG por página fixa**: `/filmes`, `/em-breve` e `/cinemas` já
  recebem o título no card; dá para pôr pôsteres em mosaico no card dessas
  listas para chamar mais atenção no compartilhamento.
