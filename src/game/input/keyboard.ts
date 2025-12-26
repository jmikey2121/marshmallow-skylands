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
}

export function pollKeyboard(): KeyboardFrameInput {
  const forward = keysDown.has("KeyW") || keysDown.has("ArrowUp");
  const back = keysDown.has("KeyS") || keysDown.has("ArrowDown");
  const left = keysDown.has("KeyA") || keysDown.has("ArrowLeft");
  const right = keysDown.has("KeyD") || keysDown.has("ArrowRight");

  const moveX = (right ? 1 : 0) + (left ? -1 : 0);
  const moveZ = (back ? 1 : 0) + (forward ? -1 : 0);

  const jumpPressed = justPressed.has("Space");
  const jumpReleased = justReleased.has("Space");
  const resetPressed = justPressed.has("KeyR");
  const resetReleased = justReleased.has("KeyR");
  const pausePressed = justPressed.has("Escape");

  justPressed.delete("Space");
  justPressed.delete("KeyR");
  justPressed.delete("Escape");

  justReleased.delete("Space");
  justReleased.delete("KeyR");

  return {
    moveX,
    moveZ,
    runHeld: keysDown.has("ShiftLeft") || keysDown.has("ShiftRight"),
    jumpPressed,
    jumpHeld: keysDown.has("Space"),
    jumpReleased,
    resetPressed,
    resetHeld: keysDown.has("KeyR"),
    resetReleased,
    pausePressed,
  };
}
