"use client";

import { useEffect, useRef, useState } from "react";

export function useFpsText(enabled: boolean) {
  const raf = useRef<number | null>(null);
  const last = useRef<number>(0);
  const frames = useRef<number>(0);
  const [fps, setFps] = useState<string>("");

  useEffect(() => {
    if (!enabled) {
      if (raf.current) cancelAnimationFrame(raf.current);
      raf.current = null;
      setFps("");
      return;
    }

    last.current = performance.now();
    frames.current = 0;

    const loop = () => {
      frames.current += 1;
      const t = performance.now();
      const dt = t - last.current;
      if (dt >= 500) {
        const fpsNow = (frames.current / dt) * 1000;
        setFps(`${fpsNow.toFixed(0)} FPS`);
        frames.current = 0;
        last.current = t;
      }
      raf.current = requestAnimationFrame(loop);
    };

    raf.current = requestAnimationFrame(loop);
    return () => {
      if (raf.current) cancelAnimationFrame(raf.current);
      raf.current = null;
    };
  }, [enabled]);

  return fps;
}
