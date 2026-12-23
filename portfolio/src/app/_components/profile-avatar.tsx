"use client";

import { useState } from "react";

export default function ProfileAvatar() {
  const [showWink, setShowWink] = useState(false);

  return (
    <button
      type="button"
      aria-label="Alternar avatar"
      aria-pressed={showWink}
      onClick={() => setShowWink((current) => !current)}
      className="block size-14 cursor-pointer overflow-hidden rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4"
    >
      <img
        src={showWink ? "/images/wink.svg" : "/images/monogram.svg"}
        alt=""
        width={56}
        height={56}
        className="size-full object-cover"
      />
    </button>
  );
}
