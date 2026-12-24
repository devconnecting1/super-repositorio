"use client";

import { OnlineUsers } from "./online-users";

const equipe = [
  { id: "1", name: "Marina Duarte" },
  { id: "2", name: "Rafael Nunes" },
  { id: "3", name: "Juliana Peçanha" },
  { id: "4", name: "Caio Ferraz" },
  { id: "5", name: "Priscila Amorim" },
  { id: "6", name: "Diego Sampaio" },
];

export default function Example() {
  return <OnlineUsers users={equipe} />;
}
