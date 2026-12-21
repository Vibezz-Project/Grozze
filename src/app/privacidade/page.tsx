import type { Metadata } from 'next';
import { pageMetadata } from '@/shared/lib/seo';
import { CookiePreferencesButton } from '@/features/shell';

export const metadata: Metadata = pageMetadata({
  title: 'Política de Privacidade',
  path: '/privacidade',
  description: 'Como a Grozze coleta, usa e protege seus dados pessoais.',
});

export default function Page() {
  return (
    <div className="page pt-[120px] max-sm:pt-[101px] pb-13 min-h-[65vh]">
      <article className="w-[min(1220px,calc(100%-56px))] max-sm:w-[calc(100%-32px)] mx-auto max-w-[860px]">
        <h1 className="text-[46px] max-sm:text-[35px] leading-[1.1] -tracking-[0.045em] mb-5">
          Política de Privacidade
        </h1>
        <h2 className="text-2xl mt-7 mb-2.5">Dados armazenados</h2>
        <p className="text-[#c0cbc2] text-base leading-[1.75]">
          Nome, e-mail, favoritos, preferências e formulários enviados são
          guardados neste navegador. Não há cadastro em servidor nem envio
          automático a um CRM.
        </p>
        <h2 className="text-2xl mt-7 mb-2.5">Localização</h2>
        <p className="text-[#c0cbc2] text-base leading-[1.75]">
          A localização exata só é solicitada ao selecionar a opção de
          geolocalização. Ela é usada na sessão para calcular proximidade dos
          cinemas; não é enviada a um servidor da Grozze nesta versão.
        </p>
        <h2 className="text-2xl mt-7 mb-2.5">Serviços externos</h2>
        <p className="text-[#c0cbc2] text-base leading-[1.75]">
          Imagens remotas podem ser carregadas dos endereços existentes no
          catálogo. O player de trailer e o mapa são carregados apenas quando
          acionados e utilizam serviços externos, sujeitos às políticas dos
          respectivos provedores. O site usa o Google Tag Manager para medir a
          audiência: os cookies de medição e de publicidade do Google só são
          ativados se você aceitar as preferências opcionais.
        </p>
        <h2 className="text-2xl mt-7 mb-2.5">Medição de audiência</h2>
        <p className="text-[#c0cbc2] text-base leading-[1.75]">
          Para entender como o site é usado, registramos ações como páginas
          vistas, buscas, trailers abertos, sessões consultadas, cliques para
          comprar ingresso, favoritos, compartilhamentos, filtros usados, links
          clicados, quanto da página foi rolado e erros que aconteceram. Junto
          com elas vão a cidade escolhida, os gêneros e formatos preferidos e os
          filmes e cinemas favoritos. Quando você está na sua conta, enviamos
          também um identificador interno da conta, que não é seu nome nem seu
          e-mail, para reconhecer suas visitas em diferentes aparelhos. Esses
          dados vão para o Google Analytics, por meio do Google Tag Manager, e
          só são medidos com cookies se você aceitar as preferências opcionais.
        </p>
        <p className="text-[#c0cbc2] text-base leading-[1.75]">
          Os links de compra levam a marcação <code>utm_source=grozze</code>,
          para que o site de venda saiba que a visita veio da Grozze. Nenhum
          dado pessoal vai nesse link.
        </p>
        <h2 className="text-2xl mt-7 mb-2.5">Preferências e controle</h2>
        <p className="text-[#c0cbc2] text-base leading-[1.75] mb-4">
          Você pode rever a escolha de cookies no painel abaixo a qualquer
          momento; recusar as opcionais desativa a medição do Google. Limpar os
          dados do site no navegador remove o armazenamento local.
        </p>
        <CookiePreferencesButton />
        <h2 className="text-2xl mt-7 mb-2.5">Contato</h2>
        <p className="text-[#c0cbc2] text-base leading-[1.75]">
          As mensagens enviadas pelo formulário de contato ficam armazenadas
          neste navegador.
        </p>
      </article>
    </div>
  );
}
