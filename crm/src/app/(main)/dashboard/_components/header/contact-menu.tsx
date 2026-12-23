"use client";

import Link from "next/link";

import { siWhatsapp } from "simple-icons";

import { SimpleIcon } from "@/components/simple-icon";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { APP_CONFIG } from "@/config/app-config";

const links = [
  {
    label: "Falar pelo WhatsApp",
    href: APP_CONFIG.whatsapp,
  },
  {
    label: "Sobre o SIGRA",
    href: "/",
  },
  {
    label: "Blocos",
    href: "https://host-blocos.vercel.app",
  },
  {
    label: "Portfólio",
    href: "https://host-matheus-moraes.vercel.app",
  },
];

export function ContactMenu() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button size="icon" aria-label="Contato e outros projetos">
          <SimpleIcon icon={siWhatsapp} className="fill-primary-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Contato</DropdownMenuLabel>
          {links.map((link) => (
            <DropdownMenuItem key={link.href} asChild>
              <Link prefetch={false} href={link.href} target="_blank" rel="noreferrer">
                {link.label}
              </Link>
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
