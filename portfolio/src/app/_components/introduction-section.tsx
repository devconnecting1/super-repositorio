import { whatsappUrl } from "@/config/contact";

import ContactHighlight from "./contact-highlight";
import ProfileAvatar from "./profile-avatar";

export default function IntroductionSection() {
  return (
    <section id="about" className="flex flex-col gap-4 text-[15px] leading-6 text-pretty text-neutral-800">
      <ProfileAvatar />
      <div className="mt-1">
        <h1
          id="intro-heading"
          className="mb-1.5 text-base leading-[1.3] font-[450] tracking-[-0.015em] text-neutral-900"
        >
          Oi, eu sou Matheus Moraes.
        </h1>
        <p>Trabalho com serviços de TI e IA no Brasil.</p>
      </div>
      <div className="flex flex-col gap-4">
        <p>Faço implantação de software, com mensalidade e suporte.</p>
        <p>Também ensino a usar IA e dou suporte técnico de computador.</p>
        <p>
          Tenho 22 anos e moro em Nova Iguaçu. Mexo com tecnologia desde os 7 ou 8 anos e sou fascinado por computação,
          inteligência artificial, projetos abertos e ciência.
        </p>
        <p>
          Aprendi tudo sozinho, sem faculdade, curso ou diploma, porque vim de uma família sem condições de pagar por
          isso. O que sei, construí por amor.
        </p>
        <p>
          Crio projetos, do zero ou com código aberto, para resolver problemas reais de pessoas, equipes e empresas. Meu
          sonho é ser cientista da computação e ajudar a humanidade a avançar.
        </p>
        <ContactHighlight>
          {whatsappUrl ? (
            <p>
              Tem um problema pra resolver?{" "}
              <a href={whatsappUrl} target="_blank" rel="noopener">
                Me chama no WhatsApp
              </a>
              .
            </p>
          ) : (
            <p>Para falar comigo, é pelo WhatsApp. O link entra aqui em breve.</p>
          )}
        </ContactHighlight>
      </div>
    </section>
  );
}
