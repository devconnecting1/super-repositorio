import Link from "next/link";

import type { Metadata } from "next";

import { BLOCK_AFTER_DAYS, READ_ONLY_AFTER_DAYS } from "@/lib/billing";

import { LegalList, LegalPage, LegalSection, Term, WhatsAppLink } from "../_components/legal-page";

export const metadata: Metadata = {
  title: "Termos de Uso",
  description: "As regras para usar o SIGRA: conta, mensalidade, atraso, cancelamento e responsabilidades.",
  alternates: { canonical: "/termos" },
};

export default function Page() {
  return (
    <LegalPage
      title="Termos de Uso"
      intro="Estas são as regras para usar o SIGRA. Ao criar uma conta, você concorda com elas."
    >
      <LegalSection title="O que é o SIGRA">
        <p>
          O SIGRA é um sistema na internet, em português, para empresas e profissionais cuidarem de clientes, cobranças
          e atendimento. Quem oferece é Matheus Moraes. O contato é pelo <WhatsAppLink />.
        </p>
        <p>
          Para usar o painel é preciso ter uma conta. Algumas telas ainda mostram só exemplos, e avisam isso no topo.
        </p>
      </LegalSection>

      <LegalSection title="Sua conta">
        <LegalList>
          <li>Para criar uma conta, você precisa ter 18 anos ou mais e poder agir pela empresa.</li>
          <li>Informe dados verdadeiros e não divida a sua senha.</li>
          <li>
            Se esquecer a senha, crie outra por "Esqueci minha senha", na tela de entrar. Se o e-mail não chegar, fale
            pelo <WhatsAppLink />.
          </li>
        </LegalList>
      </LegalSection>

      <LegalSection title="Os dados são da sua empresa">
        <p>
          O que a sua empresa registra é dela. O SIGRA usa esses dados para prestar o serviço, como explica a{" "}
          <Link href="/privacidade" prefetch={false} className="text-foreground underline underline-offset-4">
            Política de Privacidade
          </Link>
          . Cabe à empresa ter o direito de registrar dados de outras pessoas e atender os pedidos delas.
        </p>
        <p>As cobranças que você anota no SIGRA são um controle seu. O SIGRA não recebe dinheiro dos seus clientes.</p>
      </LegalSection>

      <LegalSection title="PIX para os seus clientes">
        <LegalList>
          <li>
            Se a sua empresa cadastrar a chave PIX dela, o SIGRA monta o QR e o copia e cola de cada cobrança. O
            dinheiro vai direto da conta de quem paga para a sua: o SIGRA não passa por ele nem fica com parte.
          </li>
          <li>O SIGRA não vê se o PIX chegou. Confira no seu banco e marque a cobrança como paga.</li>
          <li>
            Quem cadastra e troca a chave é o dono da conta. Confira a chave e o nome que o banco mostra antes de
            cobrar.
          </li>
          <li>Tarifas que o seu banco cobrar pelos PIX recebidos são por conta da sua empresa.</li>
          <li>
            Só cobre quem deve à sua empresa. Os dados de quem paga e o conteúdo da cobrança são responsabilidade dela.
          </li>
        </LegalList>
      </LegalSection>

      <LegalSection title="O que não pode">
        <LegalList>
          <li>usar o SIGRA para algo ilegal, para enganar alguém ou para mandar spam;</li>
          <li>registrar dados obtidos de forma irregular, prontuários ou outros dados sensíveis;</li>
          <li>tentar ver dados de outra empresa, contornar bloqueios ou sobrecarregar o site;</li>
          <li>revender o acesso sem combinar antes.</li>
        </LegalList>
      </LegalSection>

      <LegalSection title="Mensalidade">
        <LegalList>
          <li>
            <Term>Valor:</Term> aparece na tela Assinatura antes de você assinar. Sem assinar, nada é cobrado.
          </li>
          <li>
            <Term>Cobrança:</Term> por PIX, uma vez por mês. A tela mostra o QR e o copia e cola, e você paga no app do
            seu banco: nada é debitado sozinho. A assinatura começa quando o primeiro pagamento é conferido, e quem paga
            durante o teste grátis só começa a contar o mês quando o teste termina.
          </li>
          <li>
            <Term>Reajuste:</Term> se o valor mudar, avisamos pelo menos 30 dias antes.
          </li>
        </LegalList>
      </LegalSection>

      <LegalSection title="Atraso no pagamento">
        <LegalList>
          <li>
            Com <Term>{READ_ONLY_AFTER_DAYS} dias</Term> de atraso, a conta fica só para leitura.
          </li>
          <li>
            Com <Term>{BLOCK_AFTER_DAYS} dias</Term>, só as telas de pagamento e de segurança abrem.
          </li>
          <li>Nada é apagado, e o acesso volta quando o pagamento é confirmado.</li>
        </LegalList>
      </LegalSection>

      <LegalSection title="Cancelamento">
        <p>
          Você pode cancelar quando quiser, pelo <WhatsAppLink />. Depois do cancelamento, não há novas cobranças. Se
          quiser uma cópia dos dados, peça na mesma conversa antes de apagá-los.
        </p>
        <p>
          O dono também pode excluir a conta em Configurações &gt; Segurança. Isso encerra a assinatura e apaga os dados
          para sempre. Mensalidade já vencida continua devida.
        </p>
        <p>
          Quando o Código de Defesa do Consumidor se aplicar, você pode desistir em até 7 dias depois de assinar e
          receber de volta o que pagou.
        </p>
      </LegalSection>

      <LegalSection title="Funcionamento e cópia dos dados">
        <p>
          O SIGRA pode ficar fora do ar por manutenção, falha ou problema em um serviço de que depende. Não há garantia
          de funcionamento sem interrupção. Hoje também não há cópia de segurança automática: guarde à parte o que não
          pode perder.
        </p>
        <p>
          Telas e funções podem mudar. Se o SIGRA for encerrar, avisamos antes, com tempo para você pedir uma cópia dos
          seus dados.
        </p>
      </LegalSection>

      <LegalSection title="Responsabilidade">
        <p>
          O SIGRA ajuda a organizar. As decisões do negócio e o cumprimento das leis do seu segmento são da sua empresa.
          Na medida em que a lei permitir, o SIGRA não responde por lucro que se deixou de ganhar nem por dano causado
          por uso contrário a estes termos. Nada aqui tira um direito garantido por lei.
        </p>
      </LegalSection>

      <LegalSection title="Suspensão e mudanças">
        <p>
          Uma conta que descumpra estes termos ou coloque outras pessoas em risco pode ser suspensa, com aviso do
          motivo.
        </p>
        <p>
          Se os termos mudarem, a data no topo muda e quem tem conta é avisado antes. Quem não concordar pode cancelar.
        </p>
      </LegalSection>

      <LegalSection title="Lei aplicável">
        <p>Vale a lei brasileira. Na relação de consumo, a ação pode ser proposta onde o consumidor mora.</p>
      </LegalSection>
    </LegalPage>
  );
}
