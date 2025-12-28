"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { setTouchJumpButtonDown, setTouchMove } from "@/game/input/keyboard";
import { useGameStore } from "@/game/state/store";
import { clamp } from "@/game/utils/math";

function useIsTouchDevice() {
  return useMemo(() => {
    if (typeof navigator === "undefined") return false;
    return (navigator.maxTouchPoints ?? 0) > 0;
  }, []);
}

export function TouchControls() {
  const status = useGameStore((s) => s.status);
  const isTouchDevice = useIsTouchDevice();

  const [stick, setStick] = useState({ x: 0, y: 0 });
  const [stickPointerId, setStickPointerId] = useState<number | null>(null);
  const stickPointerIdRef = useRef<number | null>(null);
  const origin = useRef({ x: 0, y: 0 });
  const radiusPx = 44; // visual radius for normalization

  const resetStick = useCallback((expectedPointerId?: number) => {
    if (expectedPointerId !== undefined && stickPointerIdRef.current !== expectedPointerId) return;
    stickPointerIdRef.current = null;
    setStickPointerId(null);
    setStick({ x: 0, y: 0 });
    setTouchMove(0, 0);
  }, []);

  useEffect(() => {
    stickPointerIdRef.current = stickPointerId;
  }, [stickPointerId]);

  useEffect(() => {
    if (stickPointerId === null) return;

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "touch") return;
      if (e.pointerId !== stickPointerId) return;

      const dx = e.clientX - origin.current.x;
      const dy = e.clientY - origin.current.y;
      const len = Math.hypot(dx, dy) || 1;
      const max = radiusPx;
      const nx = (dx / Math.max(1, len)) * Math.min(max, len);
      const ny = (dy / Math.max(1, len)) * Math.min(max, len);

      const moveX = clamp(nx / max, -1, 1);
      const moveZ = clamp(ny / max, -1, 1);
      setStick({ x: nx, y: ny });
      setTouchMove(moveX, moveZ);
      e.preventDefault();
    };

    const stop = (e?: PointerEvent) => {
      if (e && e.pointerType === "touch" && e.pointerId !== stickPointerId) return;
      resetStick();
    };

    const onUp = (e: PointerEvent) => stop(e);
    const onCancel = (e: PointerEvent) => stop(e);
    const onBlur = () => stop();
    const onVisibility = () => {
      if (document.visibilityState !== "visible") stop();
    };

    window.addEventListener("pointermove", onMove, { passive: false });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
    window.addEventListener("blur", onBlur);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [resetStick, stickPointerId]);

  useEffect(() => {
    // Safety: if this component unmounts, zero inputs.
    return () => {
      setTouchMove(0, 0);
      setTouchJumpButtonDown(false);
    };
  }, []);

  if (!isTouchDevice) return null;
  if (status !== "playing") return null;

  return (
    <div className="pointer-events-none absolute inset-0">
      {/* Joystick reset fallback */}
      <div className="pointer-events-auto absolute left-1/2 top-4 -translate-x-1/2" data-ml-nojump="1">
        <button
          type="button"
          className="rounded-full border border-foreground/20 bg-background/40 px-3 py-1 text-xs font-semibold text-foreground/80 backdrop-blur"
          style={{ touchAction: "none" }}
          onPointerDown={(e) => {
            if (e.pointerType !== "touch") return;
            resetStick();
            e.preventDefault();
          }}
        >
          Reset
        </button>
      </div>

      {/* Joystick */}
      <div
        className="pointer-events-auto absolute bottom-6 left-6 select-none"
        data-ml-nojump="1"
      >
        <div
          className="relative h-[112px] w-[112px] rounded-full border border-foreground/20 bg-background/40 backdrop-blur"
          style={{ touchAction: "none" }}
          onPointerDown={(e) => {
            if (e.pointerType !== "touch") return;
            if (stickPointerId !== null) return;
            stickPointerIdRef.current = e.pointerId;
            setStickPointerId(e.pointerId);
            origin.current = { x: e.clientX, y: e.clientY };

            try {
              (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
            } catch {
              // Ignore.
            }

            // Start neutral on touch-down (more forgiving and less "twitchy").
            setStick({ x: 0, y: 0 });
            setTouchMove(0, 0);
            e.preventDefault();
          }}
          onPointerUp={(e) => {
            if (e.pointerType !== "touch") return;
            resetStick(e.pointerId);
            e.preventDefault();
          }}
          onPointerCancel={(e) => {
            if (e.pointerType !== "touch") return;
            resetStick(e.pointerId);
          }}
        >
          <div
            className="absolute left-1/2 top-1/2 h-[54px] w-[54px] rounded-full border border-foreground/25 bg-background/70"
            style={{ transform: `translate(-50%, -50%) translate(${stick.x}px, ${stick.y}px)` }}
          />
        </div>
      </div>

      {/* Jump */}
      <div className="pointer-events-auto absolute bottom-6 right-6" data-ml-nojump="1">
        <button
          type="button"
          className="h-16 w-16 rounded-full border border-foreground/20 bg-background/40 text-sm font-semibold text-foreground/80 backdrop-blur"
          style={{ touchAction: "none" }}
          onPointerDown={(e) => {
            if (e.pointerType !== "touch") return;
            try {
              (e.currentTarget as HTMLButtonElement).setPointerCapture(e.pointerId);
            } catch {
              // Ignore.
            }
            setTouchJumpButtonDown(true);
            e.preventDefault();
          }}
          onPointerUp={(e) => {
            if (e.pointerType !== "touch") return;
            setTouchJumpButtonDown(false);
            e.preventDefault();
          }}
          onPointerCancel={() => setTouchJumpButtonDown(false)}
        >
          Jump
        </button>
      </div>
    </div>
  );
}
