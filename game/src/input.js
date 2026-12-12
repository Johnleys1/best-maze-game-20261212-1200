// Keyboard and mouse input. Held movement keys are polled each frame;
// one-shot actions (pause, restart, compass, mute, start) fire on keydown
// and are handed to the main module through callbacks.

export function createInput(canvas, handlers) {
  const held = { up: false, down: false, left: false, right: false };

  const movementKeys = {
    ArrowUp: "up",
    KeyW: "up",
    ArrowDown: "down",
    KeyS: "down",
    ArrowLeft: "left",
    KeyA: "left",
    ArrowRight: "right",
    KeyD: "right",
  };

  window.addEventListener("keydown", (event) => {
    const direction = movementKeys[event.code];
    if (direction) {
      held[direction] = true;
      event.preventDefault();
      return;
    }
    if (event.repeat) return;
    if (event.code === "Space") {
      event.preventDefault();
      handlers.onCompass();
    } else if (event.code === "KeyP" || event.code === "Escape") {
      handlers.onPauseToggle();
    } else if (event.code === "KeyR") {
      handlers.onRestart();
    } else if (event.code === "KeyM") {
      handlers.onMuteToggle();
    } else if (event.code === "Enter") {
      handlers.onConfirm();
    }
  });

  window.addEventListener("keyup", (event) => {
    const direction = movementKeys[event.code];
    if (direction) held[direction] = false;
  });

  window.addEventListener("blur", () => {
    held.up = held.down = held.left = held.right = false;
  });

  // Clicks are reported in canvas coordinates (the canvas is scaled by
  // CSS to fit the window, so map through its bounding rectangle).
  canvas.addEventListener("pointerdown", (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    handlers.onClick(x, y);
  });

  return held;
}
