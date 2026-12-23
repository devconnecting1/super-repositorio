"use client";

import { useEffect, useRef, useState } from "react";

import Link from "next/link";

import { Command } from "lucide-react";
import { siWhatsapp } from "simple-icons";

import { SimpleIcon } from "@/components/simple-icon";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { APP_CONFIG } from "@/config/app-config";
import {
  type Answers,
  CONTACT_STATUSES,
  findSegment,
  type PriorityId,
  SEGMENTS,
  type SegmentId,
  segmentPriorities,
  TEAM_SIZES,
} from "@/data/segments";
import { useAccount } from "@/lib/account-context.client";
import { saveSegment, saveTeamSize } from "@/lib/segment-choice.client";
import { useSave } from "@/lib/use-save.client";
import { addClient, saveCompany } from "@/server/data-actions";

import { MultiChoice, SingleChoice } from "./choice-cards";
import { type Contact, FirstSteps } from "./first-steps";
import { PanelPreview } from "./panel-preview";
import { SegmentModules } from "./segment-modules";

const STEPS = [
  { title: "Conte sobre o seu negócio", description: "Assim o SIGRA mostra os módulos e os nomes do seu ramo." },
  { title: "O que você quer resolver primeiro?", description: "Isso decide o que aparece primeiro no painel." },
  { title: "De onde vêm os seus clientes?", description: "Pode marcar mais de um." },
  { title: "Seu painel está pronto", description: "Uma prévia. Nesta demonstração o painel de verdade não muda." },
  { title: "Primeiros passos", description: "Faça agora ou deixe para depois." },
];

// Os três primeiros passos são perguntas; "Pular" apaga a resposta do passo e segue.
const CLEARED: Partial<Answers>[] = [{ segment: null, teamSize: null }, { priority: null }, { channels: [] }];

export function OnboardingFlow() {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Answers>({ segment: null, teamSize: null, priority: null, channels: [] });
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [invites, setInvites] = useState<string[]>([]);
  const account = useAccount();
  const { saving, run } = useSave();
  const heading = useRef<HTMLHeadingElement>(null);
  const previousStep = useRef(step);

  // Leva o foco ao título quando o passo muda, para o leitor de tela anunciar.
  useEffect(() => {
    if (previousStep.current === step) return;
    previousStep.current = step;
    heading.current?.focus();
    window.scrollTo({ top: 0 });
  }, [step]);

  const update = (changes: Partial<Answers>) => setAnswers((current) => ({ ...current, ...changes }));
  const advance = () => setStep((current) => Math.min(current + 1, STEPS.length - 1));
  // Com conta, o ramo e o tamanho da equipe ficam salvos na empresa assim que são respondidos.
  const next = () => {
    if (!account || step !== 0 || !answers.segment) return advance();
    const choice = { segment: answers.segment, teamSize: answers.teamSize };
    run(() => saveCompany(choice), advance);
  };
  const back = () => setStep((current) => Math.max(current - 1, 0));
  const skip = () => {
    if (step === 0) {
      saveSegment(null);
      saveTeamSize(null);
    }
    update(CLEARED[step]);
    advance();
  };

  const segment = findSegment(answers.segment);
  // A pergunta sobre a origem usa o nome que o ramo dá a quem atende.
  const title = step === 2 ? `De onde vêm os seus ${segment.contact}s?` : STEPS[step].title;
  const isQuestion = step < CLEARED.length;
  const isLast = step === STEPS.length - 1;
  // Com conta, o primeiro lugar é a lista de clientes, que já grava de verdade.
  const panelUrl = account ? "/dashboard/clientes" : "/dashboard/crm";
  const description =
    account && step === 3 ? "Uma prévia do que aparece no menu da sua empresa." : STEPS[step].description;

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col gap-8 px-4 py-6 sm:py-10">
      <header className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 font-medium">
          <Command aria-hidden className="size-4" />
          {APP_CONFIG.name}
        </div>
        <Button asChild variant="ghost" size="sm">
          <Link prefetch={false} href={panelUrl}>
            Pular tudo
          </Link>
        </Button>
      </header>

      <div className="space-y-2">
        <p className="text-muted-foreground text-xs tabular-nums">
          Passo {step + 1} de {STEPS.length}
        </p>
        <Progress value={((step + 1) / STEPS.length) * 100} aria-label="Andamento do cadastro" />
      </div>

      <section className="flex flex-1 flex-col gap-6">
        <div className="space-y-1">
          <h1 ref={heading} tabIndex={-1} className="text-2xl font-medium tracking-tight outline-none">
            {title}
          </h1>
          <p className="text-muted-foreground text-sm">{description}</p>
        </div>

        {step === 0 && (
          <div className="flex flex-col gap-6">
            <SingleChoice
              name="segment"
              legend="Qual é o ramo?"
              options={SEGMENTS}
              value={answers.segment}
              onChange={(value) => {
                update({ segment: value as SegmentId });
                saveSegment(value as SegmentId);
              }}
              compact
            />
            <SingleChoice
              name="team"
              legend="Quantas pessoas vão usar?"
              description="Isso muda os módulos e o que aparece no último passo."
              options={TEAM_SIZES}
              value={answers.teamSize}
              onChange={(teamSize) => {
                update({ teamSize });
                saveTeamSize(teamSize);
              }}
            />
            <SegmentModules
              segment={SEGMENTS.find((segment) => segment.id === answers.segment)}
              teamSize={answers.teamSize}
            />
          </div>
        )}
        {step === 1 && (
          <SingleChoice
            name="priority"
            legend="Escolha um"
            options={segmentPriorities(segment)}
            value={answers.priority}
            onChange={(value) => update({ priority: value as PriorityId })}
          />
        )}
        {step === 2 && (
          <MultiChoice
            name="channel"
            legend="Canais"
            options={segment.channels}
            values={answers.channels}
            onChange={(channels) => update({ channels })}
          />
        )}
        {step === 3 && <PanelPreview answers={answers} />}
        {step === 4 && (
          <FirstSteps
            contactNoun={segment.contact}
            statuses={account ? segment.stages : CONTACT_STATUSES}
            saved={account !== null}
            saving={saving}
            contacts={contacts}
            invites={invites}
            teamSize={answers.teamSize}
            onAddContact={(contact, done) => {
              const add = () => {
                setContacts((current) => [...current, { ...contact, id: current.length + 1 }]);
                done();
              };
              if (!account) return add();
              const { name, phone, status } = contact;
              run(() => addClient({ name, phone, stage: status, detail: "", origin: "" }), add);
            }}
            onAddInvite={(email) => setInvites((current) => [...current, email])}
          />
        )}
      </section>

      <footer className="flex flex-col gap-4">
        <div className="flex items-center gap-2">
          {step > 0 && (
            <Button type="button" variant="outline" onClick={back}>
              Voltar
            </Button>
          )}
          <div className="ml-auto flex items-center gap-2">
            {isQuestion && (
              <Button type="button" variant="ghost" onClick={skip}>
                Pular
              </Button>
            )}
            {isLast ? (
              <Button asChild>
                <Link prefetch={false} href={panelUrl}>
                  Ir para o painel
                </Link>
              </Button>
            ) : (
              <Button type="button" onClick={next} disabled={saving}>
                Continuar
              </Button>
            )}
          </div>
        </div>
        <a
          href={APP_CONFIG.whatsapp}
          target="_blank"
          rel="noreferrer"
          className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 self-center text-xs"
        >
          <SimpleIcon icon={siWhatsapp} aria-hidden className="size-3 fill-current" />
          Precisa de ajuda? Fale pelo WhatsApp
        </a>
      </footer>
    </main>
  );
}
