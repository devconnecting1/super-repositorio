import Link from "next/link";

import type { Metadata } from "next";

import { LegalList, LegalPage, LegalSection, Term, WhatsAppLink } from "../_components/legal-page";

export const metadata: Metadata = {
  title: "Política de Privacidade",
  description: "Quais dados o SIGRA usa, para quê, com quem eles passam e o que você pode pedir, segundo a LGPD.",
  alternates: { canonical: "/privacidade" },
};

export default function Page() {
  return (
    <LegalPage
      title="Política de Privacidade"
      intro="Aqui está quais dados o SIGRA usa, para quê, com quem eles passam e o que você pode pedir. Vale a Lei Geral de Proteção de Dados (Lei 13.709/2018, a LGPD)."
    >
      <LegalSection title="Quem é responsável">
        <p>
          O SIGRA é oferecido por Matheus Moraes. Para falar sobre os seus dados, chame no <WhatsAppLink />.
        </p>
        <p>Há dois casos diferentes:</p>
        <LegalList>
          <li>
            <Term>Dados da sua conta e da sua assinatura:</Term> quem decide como são usados é o SIGRA (controlador).
          </li>
          <li>
            <Term>Dados que a sua empresa cadastra sobre os clientes dela:</Term> quem decide é a sua empresa
            (controladora). O SIGRA guarda e mostra esses dados para ela (operador).
          </li>
        </LegalList>
        <p>
          Por exemplo: se o Estúdio Ipê cadastra Marina Duarte como cliente, é ao Estúdio Ipê que Marina pede para ver,
          corrigir ou apagar os dados. O SIGRA ajuda a empresa a atender.
        </p>
      </LegalSection>

      <LegalSection title="Quais dados e para quê">
        <LegalList>
          <li>
            <Term>Cadastro:</Term> seu nome, nome da empresa, e-mail e senha, para criar a conta e você entrar. A senha
            é guardada embaralhada e ninguém consegue lê-la.
          </li>
          <li>
            <Term>Empresa:</Term> segmento e tamanho da equipe, para mostrar os módulos certos.
          </li>
          <li>
            <Term>O que você registra:</Term> clientes (nome, telefone e anotações), cobranças, cardápio, serviços,
            planos, pedidos, agenda, tarefas, imóveis, contratos e os outros registros do seu segmento, além dos
            arquivos que você enviar, para o sistema funcionar.
          </li>
          <li>
            <Term>Assinatura:</Term> nome ou razão social, CPF ou CNPJ, e-mail e WhatsApp (opcional). O CPF ou CNPJ vai
            para o Asaas e o SIGRA não guarda. No SIGRA ficam o valor, os vencimentos, a situação das faturas e o
            WhatsApp.
          </li>
          <li>
            <Term>Pix e boleto para os seus clientes:</Term> se a sua empresa ligar a conta dela no Asaas, o SIGRA
            guarda a chave dessa conta cifrada. O nome, o CPF ou CNPJ e, se informados, o e-mail e o celular de quem
            paga vão para o Asaas da sua empresa. O SIGRA não guarda o CPF ou CNPJ; guarda o código do cliente no Asaas,
            o endereço do boleto e se ele foi pago.
          </li>
          <li>
            <Term>Nota fiscal de serviço:</Term> se a sua empresa emitir, o nome e o CPF ou CNPJ de quem recebe a nota,
            a descrição e o valor vão para o Asaas da sua empresa, que manda a nota à prefeitura ou ao sistema nacional.
            O SIGRA não guarda o CPF ou CNPJ; guarda o nome, a descrição, o valor, a situação e os links da nota.
          </li>
          <li>
            <Term>Feedback:</Term> se você enviar um pelo painel, as opções marcadas, o texto e, só se pedir para ser
            chamado, o seu WhatsApp. A mensagem é analisada com ajuda de inteligência artificial para melhorar o SIGRA.
          </li>
          <li>
            <Term>Link de captação:</Term> quem preenche o formulário de uma empresa envia o nome, o WhatsApp e a
            mensagem para essa empresa. Para barrar envios em massa, o SIGRA guarda um resumo embaralhado do IP.
          </li>
          <li>
            <Term>Erros do sistema:</Term> quando algo quebra, o SIGRA guarda o tipo e a mensagem do erro, a tela, o
            navegador, o aparelho e a hora, para consertar. Antes de guardar, tira e-mails, telefones, documentos e
            outros dados que reconhece, e não grava a tela. Um resumo sem esses dados vai para a lista de problemas do
            projeto do SIGRA no GitHub, que pode ser pública.
          </li>
          <li>
            <Term>Registros técnicos:</Term> endereço IP, data, hora e navegador, para o site funcionar e se proteger.
            Quem erra o código da área de administração tem o IP anotado.
          </li>
        </LegalList>
        <p>
          Usamos esses dados para cumprir o contrato com você, para cumprir obrigações legais e para a segurança do site
          (legítimo interesse). Não vendemos dados nem usamos os seus para publicidade.
        </p>
      </LegalSection>

      <LegalSection title="Conta Google (Agenda e Gmail)">
        <p>
          Ligar a sua conta Google é opcional e feito em Integrações. Cada ligação pede só o acesso dela, e o que o
          SIGRA usa é isto:
        </p>
        <LegalList>
          <li>
            <Term>Conta:</Term> o endereço de e-mail e o identificador da sua conta Google, para mostrar qual está
            conectada.
          </li>
          <li>
            <Term>Google Agenda:</Term> cria, altera e exclui na sua agenda os compromissos da sua empresa marcados no
            SIGRA, inclusive os que colegas marcarem, com o assunto, o nome da pessoa, o dia e a hora. Lê os seus
            eventos para mostrá-los só a você na Agenda do SIGRA. Esses eventos são lidos na hora e não são guardados.
          </li>
          <li>
            <Term>Gmail:</Term> envia os e-mails que você escreve e manda enviar. O SIGRA não lê a sua caixa de entrada.
            O destinatário, o assunto, o texto e a data do que saiu pelo SIGRA ficam guardados para o registro da sua
            empresa.
          </li>
        </LegalList>
        <p>
          A chave que dá esse acesso fica cifrada no servidor. Desconectar apaga a chave; você também pode tirar o
          acesso nas permissões da sua Conta Google. Para apagar o registro de e-mails, peça pelo <WhatsAppLink />.
        </p>
        <p>
          Os dados recebidos do Google servem só para essas funções. Não são vendidos, não são usados para publicidade
          nem para treinar inteligência artificial, e ninguém do SIGRA os lê, a não ser com a sua autorização, por
          segurança ou quando a lei obrigar. O uso e a transferência de informações recebidas das APIs do Google pelo
          SIGRA seguem a{" "}
          <a
            href="https://developers.google.com/terms/api-services-user-data-policy"
            target="_blank"
            rel="noreferrer"
            className="text-foreground underline underline-offset-4"
          >
            Política de Dados do Usuário dos Serviços de API do Google
          </a>
          , incluindo os requisitos de uso limitado.
        </p>
        <p lang="en">
          SIGRA's use and transfer of information received from Google APIs to any other app will adhere to the Google
          API Services User Data Policy, including the Limited Use requirements.
        </p>
      </LegalSection>

      <LegalSection title="Assistentes de IA">
        <p>
          O dono da conta pode ligar o uso de apps de inteligência artificial, como o Claude (Anthropic) e o ChatGPT
          (OpenAI), em Configurações &gt; Assistentes de IA. É opcional e vem desligado. Cada pessoa da equipe conecta o
          app da própria conta, e o dono escolhe, módulo por módulo, o que esses apps podem ver, criar, alterar e
          excluir. Ao ligar, fica marcado só ver.
        </p>
        <LegalList>
          <li>
            <Term>O que vai para o app:</Term> o que ele ler nos módulos liberados, como nomes, telefones, anotações,
            datas e valores, além do nome da empresa e do nome ou e-mail de quem conectou.
          </li>
          <li>
            <Term>Depois que sai do SIGRA:</Term> o uso e o prazo de guarda seguem as regras da empresa do app.
            Desconectar corta o acesso na hora, mas não apaga o que o app já leu.
          </li>
          <li>
            <Term>O que o SIGRA guarda:</Term> o nome do app, quem conectou, quando, e o que ele criou, alterou ou
            excluiu.
          </li>
          <li>
            <Term>Conta Google:</Term> o SIGRA não envia a esses apps nada que leia da sua Conta Google.
          </li>
        </LegalList>
        <p>Quando a sua empresa liga isso, é ela que decide enviar a esses apps os dados dos clientes dela.</p>
      </LegalSection>

      <LegalSection title="Com quem os dados passam">
        <LegalList>
          <li>
            <Term>Supabase:</Term> banco de dados e login. O banco fica em São Paulo.
          </li>
          <li>
            <Term>Vercel:</Term> hospedagem do site.
          </li>
          <li>
            <Term>Gmail (Google):</Term> envia o link para criar uma senha nova, então o seu e-mail passa por ele.
          </li>
          <li>
            <Term>Asaas:</Term> cobrança da mensalidade e, se a sua empresa ligar a conta dela, o Pix, o boleto e a nota
            fiscal dos clientes dela. É o Asaas que envia os avisos de vencimento por e-mail, SMS ou WhatsApp que a
            empresa escolher. Os dados do cartão são digitados na página do Asaas, e o SIGRA não os recebe.
          </li>
          <li>
            <Term>WhatsApp:</Term> quando você abre uma conversa por um link, inclusive os lembretes que a sua empresa
            envia do próprio aparelho, ou recebe um lembrete de vencimento no número informado.
          </li>
          <li>
            <Term>Google:</Term> se você conectar a sua conta, os compromissos vão para a sua Google Agenda e os e-mails
            saem pelo seu Gmail.
          </li>
          <li>
            <Term>Anthropic:</Term> a inteligência artificial Claude ajuda a analisar o feedback enviado pelo painel e
            os erros do sistema.
          </li>
          <li>
            <Term>GitHub (Microsoft):</Term> guarda o resumo dos erros do sistema, para a correção.
          </li>
          <li>
            <Term>Apps de IA que a sua equipe conectar:</Term> Claude (Anthropic), ChatGPT (OpenAI) ou outro, só com o
            que o dono liberou.
          </li>
          <li>
            <Term>Autoridades:</Term> quando a lei ou uma ordem judicial obrigar.
          </li>
        </LegalList>
        <p>
          Supabase, Vercel, WhatsApp, Google, Anthropic, GitHub e OpenAI são de empresas de fora do Brasil, então parte
          do tratamento pode acontecer em outros países.
        </p>
      </LegalSection>

      <LegalSection title="Quem consegue ver">
        <p>
          Cada empresa vê apenas os próprios dados: o banco bloqueia o acesso de uma à outra. Quem administra o SIGRA vê
          o nome das empresas, a situação das mensalidades, o WhatsApp informado na assinatura e o feedback que você
          enviar, com o seu nome e e-mail. Por cuidar do banco, também tem acesso técnico aos dados, e só o usa para
          manter o serviço, atender um pedido seu ou cumprir a lei.
        </p>
      </LegalSection>

      <LegalSection title="Cookies e o que fica no seu navegador">
        <p>
          O SIGRA usa cookies para funcionar: manter você conectado e lembrar o segmento escolhido e o visual. Não usa
          cookies de publicidade nem ferramentas que acompanham visitantes.
        </p>
        <p>
          A foto de perfil e o visual escolhido ficam só no seu navegador, e somem se você limpar os dados dele. O
          painel só abre para quem tem conta.
        </p>
        <p>A tela de Chat ainda é demonstração: o que você escreve nela não é enviado nem salvo.</p>
      </LegalSection>

      <LegalSection title="Por quanto tempo">
        <p>
          Enquanto a conta existir. Mensalidade atrasada não apaga nada. O dono da conta apaga a conta e os dados da
          empresa em Configurações &gt; Segurança, e quem foi convidado apaga o próprio acesso no mesmo lugar. Não há
          como recuperar depois. Para comprovar o pedido, guardamos a data e um resumo embaralhado do e-mail, que não
          mostra o endereço. O que a lei exigir, como registros de pagamento, pode ser guardado pelo prazo legal, no
          SIGRA ou no Asaas. Em caso de dúvida, fale pelo <WhatsAppLink />.
        </p>
      </LegalSection>

      <LegalSection title="Segurança">
        <p>
          A conexão é cifrada (HTTPS), a senha é guardada embaralhada e o banco separa os dados de cada empresa. Mesmo
          assim, nenhum sistema é totalmente seguro. Se houver um incidente que possa causar risco ou dano, avisamos as
          empresas afetadas e, quando a lei exigir, a Autoridade Nacional de Proteção de Dados (ANPD).
        </p>
      </LegalSection>

      <LegalSection title="Dados sensíveis e de menores">
        <p>
          O SIGRA não foi feito para guardar prontuários, laudos ou outros dados sensíveis, como saúde, religião ou
          biometria. Não use os campos de anotação para isso. A empresa que cadastrar dados de crianças ou adolescentes,
          como alunos, precisa seguir o que a LGPD pede para menores.
        </p>
      </LegalSection>

      <LegalSection title="Seus direitos">
        <p>Pela LGPD, você pode pedir:</p>
        <LegalList>
          <li>confirmação de que usamos os seus dados e uma cópia deles;</li>
          <li>correção do que estiver errado ou incompleto;</li>
          <li>bloqueio ou exclusão do que for excessivo ou irregular;</li>
          <li>levar os dados para outro serviço (portabilidade);</li>
          <li>saber com quem eles foram compartilhados;</li>
          <li>retirar um consentimento que tenha dado.</li>
        </LegalList>
        <p>
          Peça pelo <WhatsAppLink />. Respondemos em até 15 dias e podemos pedir que você confirme quem é. Você também
          pode reclamar à ANPD.
        </p>
      </LegalSection>

      <LegalSection title="Mudanças">
        <p>
          Se esta política mudar, a data no topo muda, e quem tem conta é avisado antes de uma mudança importante. Veja
          também os{" "}
          <Link href="/termos" prefetch={false} className="text-foreground underline underline-offset-4">
            Termos de Uso
          </Link>
          .
        </p>
      </LegalSection>
    </LegalPage>
  );
}
