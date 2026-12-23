"use client";

import { useEffect, useRef, useState } from "react";

import { ContactLink } from "./contact-highlight";
import TechStack from "./tech-stack";

const questions = [
  { id: "stack", label: "Com o que este site foi feito?" },
] as const;

type Answer = (typeof questions)[number]["id"] | "tools" | null;

export default function PortfolioFooter() {
  const [answer, setAnswer] = useState<Answer>(null);
  const footer = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const selected = answer === "tools" ? "stack" : answer;

  useEffect(() => {
    if (answer) footer.current?.scrollIntoView({ block: "nearest" });
  }, [answer]);

  function closeStack() {
    trigger.current?.focus({ preventScroll: true });
    setAnswer(null);
  }

  return (
    <footer
      ref={footer}
      id="footer"
      className={`mt-8 border-t border-neutral-200/70 pt-4 text-[15px] leading-6 text-pretty text-neutral-800 sm:mt-10 ${answer === "tools" ? "pb-4 lg:pb-16" : "pb-16"}`}
    >
      <p>
        Você chegou até aqui. <ContactLink>Quer conversar?</ContactLink> Ou talvez esteja se perguntando…
      </p>
      <div className="mt-2 flex flex-wrap gap-x-5 gap-y-3">
        {questions.map(({ id, label }) => (
          <button
            key={id}
            ref={id === "stack" ? trigger : undefined}
            type="button"
            aria-expanded={selected === id}
            aria-controls="footer-answer"
            onClick={() => setAnswer(selected === id ? null : id)}
            className="relative cursor-pointer text-neutral-600 hover:text-neutral-900 focus-visible:outline-offset-4 aria-expanded:text-neutral-900 pointer-coarse:after:absolute pointer-coarse:after:-inset-y-1.5 pointer-coarse:after:inset-x-0"
          >
            {label}
          </button>
        ))}
      </div>
      <div id="footer-answer" aria-live="polite" className="mt-2 flex flex-col items-start gap-2 empty:mt-0">
        {answer === "stack" && (
          <>
            <p>Sério? Veio até aqui só pelo meu package.json? Quanto tempo você tem?</p>
            <button
              type="button"
              className="cursor-pointer focus-visible:outline-offset-2"
              onClick={() => {
                trigger.current?.focus({ preventScroll: true });
                setAnswer("tools");
              }}
            >
              Bastante. Mostra aí.
            </button>
          </>
        )}
        {answer === "tools" && <TechStack onClose={closeStack} />}
      </div>
    </footer>
  );
}
