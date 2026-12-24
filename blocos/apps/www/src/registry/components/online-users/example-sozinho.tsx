"use client";

import { OnlineUsers } from "./online-users";

export default function Example() {
  return (
    <div className="flex flex-col items-start gap-3">
      <OnlineUsers users={[{ id: "1", name: "Marina Duarte" }]} />
      <OnlineUsers users={[]} />
    </div>
  );
}
