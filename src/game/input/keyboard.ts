"use client";

export type KeyboardFrameInput = {
  moveX: number;
  moveZ: number;
  runHeld: boolean;
  jumpPressed: boolean;
  jumpHeld: boolean;
  jumpReleased: boolean;
  resetPressed: boolean;
  resetHeld: boolean;
  resetReleased: boolean;
  pausePressed: boolean;
};

const keysDown = new Set<string>();
const justPressed = new Set<string>();
const justReleased = new Set<string>();
let listenersInstalled = false;

let touchDown = false;
let touchJustPressed = false;
let touchJustReleased = false;
let touchPointerId: number | null = null;

let touchStickX = 0;
let touchStickZ = 0;

let jumpButtonDown = false;
let jumpButtonJustPressed = false;
let jumpButtonJustReleased = false;

function isInteractiveTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return !!target.closest("button,a,input,select,textarea,label,[data-ml-nojump='1']");
}

export function setTouchMove(moveX: number, moveZ: number) {
  touchStickX = moveX;
  touchStickZ = moveZ;
}

export function setTouchJumpButtonDown(down: boolean) {
  if (down && !jumpButtonDown) jumpButtonJustPressed = true;
  if (!down && jumpButtonDown) jumpButtonJustReleased = true;
  jumpButtonDown = down;
}

function onKeyDown(e: KeyboardEvent) {
  const code = e.code;
  if (!keysDown.has(code)) justPressed.add(code);
  keysDown.add(code);

  if (code === "Space" || code === "ArrowUp" || code === "ArrowDown") e.preventDefault();
}

function onKeyUp(e: KeyboardEvent) {
  const code = e.code;
  if (keysDown.has(code)) justReleased.add(code);
  keysDown.delete(code);
}

export function ensureKeyboardListeners() {
  if (listenersInstalled) return;
  listenersInstalled = true;
  window.addEventListener("keydown", onKeyDown, { passive: false });
  window.addEventListener("keyup", onKeyUp);

  const onPointerDown = (e: PointerEvent) => {
    if (e.pointerType !== "touch") return;
    if (isInteractiveTarget(e.target)) return;
    // Treat any touch as a jump tap.
    if (!touchDown) touchJustPressed = true;
    touchDown = true;
    touchPointerId = e.pointerId;
  };

  const onPointerUp = (e: PointerEvent) => {
    if (e.pointerType !== "touch") return;
    if (touchPointerId !== null && e.pointerId !== touchPointerId) return;
    if (touchDown) touchJustReleased = true;
    touchDown = false;
    touchPointerId = null;
  };

  window.addEventListener("pointerdown", onPointerDown, { passive: true });
  window.addEventListener("pointerup", onPointerUp, { passive: true });
  window.addEventListener("pointercancel", onPointerUp, { passive: true });

  // Fallback for browsers that don't reliably emit PointerEvents for touch.
  const onTouchStart = (e: TouchEvent) => {
    if (isInteractiveTarget(e.target)) return;
    if (!touchDown) touchJustPressed = true;
    touchDown = true;
  };

  const onTouchEnd = (e: TouchEvent) => {
    if (isInteractiveTarget(e.target)) return;
    if (touchDown) touchJustReleased = true;
    touchDown = false;
    touchPointerId = null;
  };

  window.addEventListener("touchstart", onTouchStart, { passive: true });
  window.addEventListener("touchend", onTouchEnd, { passive: true });
  window.addEventListener("touchcancel", onTouchEnd, { passive: true });
}

export function pollKeyboard(): KeyboardFrameInput {
  const forward = keysDown.has("KeyW") || keysDown.has("ArrowUp");
  const back = keysDown.has("KeyS") || keysDown.has("ArrowDown");
  const left = keysDown.has("KeyA") || keysDown.has("ArrowLeft");
  const right = keysDown.has("KeyD") || keysDown.has("ArrowRight");

  const moveX = (right ? 1 : 0) + (left ? -1 : 0) + touchStickX;
  const moveZ = (back ? 1 : 0) + (forward ? -1 : 0) + touchStickZ;

  const jumpPressed = justPressed.has("Space") || touchJustPressed || jumpButtonJustPressed;
  const jumpReleased = justReleased.has("Space") || touchJustReleased || jumpButtonJustReleased;
  const resetPressed = justPressed.has("KeyR");
  const resetReleased = justReleased.has("KeyR");
  const pausePressed = justPressed.has("Escape");

  justPressed.delete("Space");
  justPressed.delete("KeyR");
  justPressed.delete("Escape");

  justReleased.delete("Space");
  justReleased.delete("KeyR");

  touchJustPressed = false;
  touchJustReleased = false;

  jumpButtonJustPressed = false;
  jumpButtonJustReleased = false;

  return {
    moveX,
    moveZ,
    runHeld: keysDown.has("ShiftLeft") || keysDown.has("ShiftRight"),
    jumpPressed,
    jumpHeld: keysDown.has("Space") || touchDown || jumpButtonDown,
    jumpReleased,
    resetPressed,
    resetHeld: keysDown.has("KeyR"),
    resetReleased,
    pausePressed,
  };
}
