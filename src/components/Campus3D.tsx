"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import campus from "./campus.png";

/**
 * The school as a 3D model, with the logo in the middle, that can be turned by dragging. A still picture of it
 * shows until the model has loaded, and stays if the browser can't draw 3D.
 */
function Campus3D() {
  const holder = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let remove: (() => void) | undefined;
    let gone = false;
    // The font is for the sign over the gate.
    Promise.all([import("@/lib/campusScene"), document.fonts.ready])
      .then(([{ showCampus }]) => {
        if (gone || !holder.current) return;
        const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        remove = showCampus(holder.current, { still });
        setReady(true);
      })
      .catch(() => setReady(false));
    return () => {
      gone = true;
      remove?.();
    };
  }, []);

  return (
    <div className="relative h-full w-full">
      <Image
        src={campus}
        alt=""
        fill
        priority
        sizes="(min-width: 768px) 55vw, 100vw"
        className={`object-contain ${ready ? "invisible" : ""}`}
      />
      <div ref={holder} className="absolute inset-0" />
    </div>
  );
}

export default Campus3D;
