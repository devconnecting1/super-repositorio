"use client";

import { Button } from "@blocos/blocks-ui/components/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@blocos/blocks-ui/components/drawer";

export default function Example() {
  return (
    <div className="flex justify-center">
      <Drawer showSwipeHandle>
        <DrawerTrigger render={<Button variant="outline" />}>Abrir gaveta</DrawerTrigger>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Compartilhar ficha</DrawerTitle>
            <DrawerDescription>Escolha como enviar para o cliente.</DrawerDescription>
          </DrawerHeader>
          <DrawerFooter>
            <Button>Enviar por e-mail</Button>
            <DrawerClose render={<Button variant="outline" />}>Fechar</DrawerClose>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    </div>
  );
}
