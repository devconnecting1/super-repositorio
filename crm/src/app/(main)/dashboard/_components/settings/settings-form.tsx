import { type ComponentProps, type ReactNode, useId } from "react";

import { cn } from "cn";

// O formato das Configurações, o mesmo do formulário do Blocos: uma seção por assunto, separadas por uma linha.

export function SettingsPanel({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("divide-y", className)} {...props} />;
}

/** Título e explicação à esquerda, campos à direita. No celular, um embaixo do outro. */
export function SettingsSection({
  title,
  description,
  children,
}: {
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="@container">
      <div className="flex flex-col gap-4 py-5 md:py-6 @2xl:flex-row @2xl:gap-10">
        <div className="flex flex-col gap-1 @2xl:w-56 @2xl:shrink-0">
          <h3 id={id} className="text-base font-medium">
            {title}
          </h3>
          {description && <p className="text-muted-foreground text-sm">{description}</p>}
        </div>
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </section>
  );
}

/** O rodapé do formulário, com os botões à direita. */
export function SettingsActions({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center justify-end gap-3 py-4">{children}</div>;
}
