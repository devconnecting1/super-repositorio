"use client";

import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@blocos/blocks-ui/components/navigation-menu";

export default function Example() {
  return (
    <div className="flex min-h-48 items-start justify-center">
      <NavigationMenu>
        <NavigationMenuList>
          <NavigationMenuItem>
            <NavigationMenuTrigger>Serviços</NavigationMenuTrigger>
            <NavigationMenuContent>
              <ul className="w-56">
                <li>
                  <NavigationMenuLink href="#">Projetos residenciais</NavigationMenuLink>
                </li>
                <li>
                  <NavigationMenuLink href="#">Reformas</NavigationMenuLink>
                </li>
                <li>
                  <NavigationMenuLink href="#">Consultoria</NavigationMenuLink>
                </li>
              </ul>
            </NavigationMenuContent>
          </NavigationMenuItem>
          <NavigationMenuItem>
            <NavigationMenuLink href="#">Contato</NavigationMenuLink>
          </NavigationMenuItem>
        </NavigationMenuList>
      </NavigationMenu>
    </div>
  );
}
