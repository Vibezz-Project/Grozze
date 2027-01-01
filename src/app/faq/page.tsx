import type { Metadata } from 'next';
import { faqJsonLd, pageMetadata } from '@/shared/lib/seo';
import { JsonLd } from '@/shared/ui';

export const metadata: Metadata = pageMetadata({
  title: 'Perguntas frequentes',
  path: '/faq',
  description:
    'Tire suas dúvidas sobre a Grozze: como encontrar sessões, comprar ingressos e salvar filmes e cinemas favoritos.',
});

/** [question, answer] */
const ITEMS: [string, string][] = [
  [
    'A Grozze vende ingressos?',
    'A Grozze ajuda a encontrar a sessão. A compra e o atendimento do ingresso são realizados pelo parceiro de venda.',
  ],
  [
    'Preciso de uma conta para buscar sessões?',
    'Não. Filmes, cinemas, horários e informações públicas podem ser consultados sem login. A conta permite guardar favoritos.',
  ],
  [
    'Onde encontro meus favoritos?',
    'Em Minha Grozze, nas abas Filmes favoritos e Cinemas favoritos. Eles ficam salvos na sua conta e aparecem quando você entra nela.',
  ],
  [
    'Como altero minha localização?',
    'Use o botão de localização no topo. A geolocalização é opcional e depende da sua autorização no navegador.',
  ],
  [
    'Posso mudar minhas preferências de cookies?',
    'Sim. O botão Preferências de cookies no rodapé e na sua conta abre o mesmo painel.',
  ],
  [
    'Os horários das sessões são atualizados?',
    'Sim. A programação é atualizada com frequência, mas o cinema pode mudar horários e salas. Confirme a sessão e o preço no site de venda antes de comprar.',
  ],
];

export default function Page() {
  return (
    <>
      <JsonLd data={faqJsonLd(ITEMS)} />
      <div className="page pt-[120px] max-sm:pt-[101px] pb-13 min-h-[65vh]">
        <article className="w-[min(1220px,calc(100%-56px))] max-sm:w-[calc(100%-32px)] mx-auto max-w-[860px]">
          <h1 className="text-[46px] max-sm:text-[35px] leading-[1.1] -tracking-[0.045em] mb-5">
            Perguntas frequentes
          </h1>
          <div className="divide-y divide-line">
            {ITEMS.map(([question, answer]) => (
              <details key={question} className="py-4.5">
                <summary className="cursor-pointer text-xl py-2">
                  {question}
                </summary>
                <p className="text-[15px] text-[#c0cbc2] leading-relaxed mt-3">
                  {answer}
                </p>
              </details>
            ))}
          </div>
        </article>
      </div>
    </>
  );
}
