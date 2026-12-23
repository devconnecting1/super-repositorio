"use client";

import { cn } from "cn";

import { AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useMe, usePerson } from "@/lib/profile-choice.client";
import { getInitials } from "@/lib/utils";

/** O nome de quem está usando, como foi escolhido neste aparelho. */
export function MyName({ part = "full" }: { readonly part?: "full" | "first" }) {
  const me = useMe();
  return part === "first" ? me.firstName : me.name;
}

export function MyEmail({ personal = false }: { readonly personal?: boolean }) {
  const me = useMe();
  return personal ? me.email.replace("@", ".pessoal@") : me.email;
}

/** Um nome dos dados de exemplo; o do usuário de exemplo vira o de quem está usando. */
export function PersonName({ name }: { readonly name: string }) {
  return usePerson(name).name;
}

/** Foto ou iniciais, para colocar dentro de um <Avatar>. */
export function PersonFace({
  name,
  className,
  imageClassName,
  letters = 2,
}: {
  readonly name: string;
  readonly className?: string;
  readonly imageClassName?: string;
  readonly letters?: 1 | 2;
}) {
  const person = usePerson(name);

  return (
    <>
      {person.avatar ? <AvatarImage src={person.avatar} alt="" className={cn(imageClassName)} /> : null}
      <AvatarFallback className={className} aria-hidden="true">
        {getInitials(person.name).slice(0, letters)}
      </AvatarFallback>
    </>
  );
}
