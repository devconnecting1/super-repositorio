import Link from "next/link";

import type { Metadata } from "next";

import { findCapture } from "@/server/capture";

import { CaptureForm } from "./_components/capture-form";

export const metadata: Metadata = {
  title: "Deixe o seu contato",
  robots: { index: false, follow: false },
};

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const target = await findCapture(token);

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-4 py-10">
      <div className="flex w-full max-w-sm flex-col gap-6">
        {target ? (
          <>
            <div className="flex flex-col gap-2">
              <h1 className="text-2xl font-medium tracking-tight break-words">{target.company}</h1>
              <p className="text-muted-foreground text-sm">Deixe o seu contato para a gente chamar você no WhatsApp.</p>
            </div>
            <CaptureForm token={token} company={target.company} />
          </>
        ) : (
          <div className="flex flex-col gap-2">
            <h1 className="text-2xl font-medium tracking-tight">Este link não está ativo</h1>
            <p className="text-muted-foreground text-sm">Peça um link novo para quem mandou este.</p>
          </div>
        )}
        <p className="text-muted-foreground text-xs">
          Formulário do{" "}
          <Link href="/" prefetch={false} className="underline underline-offset-4">
            SIGRA
          </Link>
          .
        </p>
      </div>
    </main>
  );
}
