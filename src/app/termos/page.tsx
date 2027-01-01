import Link from 'next/link';
import type { Metadata } from 'next';
import { pageMetadata } from '@/shared/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'Termos de uso',
  path: '/termos',
  description: 'Condições de uso do site e dos serviços da Grozze.',
});

export default function Page() {
  return (
    <div className="page pt-[120px] max-sm:pt-[101px] pb-13 min-h-[65vh]">
      <article className="w-[min(1220px,calc(100%-56px))] max-sm:w-[calc(100%-32px)] mx-auto max-w-[860px]">
        <h1 className="text-[46px] max-sm:text-[35px] leading-[1.1] -tracking-[0.045em] mb-5">
          Termos de Uso
        </h1>
        <h2 className="text-2xl mt-7 mb-2.5">Consulta de filmes e sessões</h2>
        <p className="text-[#c0cbc2] text-base leading-[1.75]">
          A Grozze reúne informações de filmes, cinemas e sessões, atualizadas
          com frequência. Horários, salas e preços podem ser alterados pelo
          cinema sem aviso. Confirme a disponibilidade e os valores no canal
          responsável pela venda antes de comprar.
        </p>
        <h2 className="text-2xl mt-7 mb-2.5">
          Compra e responsabilidade pelo ingresso
        </h2>
        <p className="text-[#c0cbc2] text-base leading-[1.75]">
          A Grozze não emite, reserva ou vende ingressos. A compra é feita no
          site do parceiro vendedor. Regras de preço, taxas, cancelamento,
          meia-entrada e acesso devem ser verificadas junto ao parceiro
          vendedor.
        </p>
        <h2 className="text-2xl mt-7 mb-2.5">Conta e favoritos</h2>
        <p className="text-[#c0cbc2] text-base leading-[1.75]">
          Para salvar favoritos e preferências é preciso criar uma conta. Eles
          ficam guardados nela e aparecem em qualquer aparelho em que você
          entrar. Mantenha sua senha em segredo.
        </p>
        <h2 className="text-2xl mt-7 mb-2.5">
          Conteúdo e material promocional
        </h2>
        <p className="text-[#c0cbc2] text-base leading-[1.75]">
          Cartazes, imagens, trailers e marcas pertencem aos respectivos
          titulares e são exibidos para identificar e divulgar os filmes e
          cinemas.
        </p>
        <h2 className="text-2xl mt-7 mb-2.5">Privacidade</h2>
        <p className="text-[#c0cbc2] text-base leading-[1.75] mb-4">
          Consulte a Política de Privacidade para conhecer o uso de dados
          pessoais, armazenamento e serviços externos.
        </p>
        <Link
          className="min-h-[46px] px-5 py-2.5 rounded-full border border-line inline-flex items-center gap-2 text-sm font-semibold"
          href="/privacidade"
        >
          Política de Privacidade
        </Link>
      </article>
    </div>
  );
}
