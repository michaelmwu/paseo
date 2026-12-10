const inputEvents = ["pointerdown", "keydown", "wheel", "touchstart", "input"] as const;

export function subscribeWebUserActivity(target: Window, onInput: () => void): () => void {
  const onEvent = (event: Event) => {
    if (
      event.isTrusted &&
      target.document.visibilityState === "visible" &&
      target.document.hasFocus()
    ) {
      onInput();
    }
  };
  for (const event of inputEvents) {
    target.addEventListener(event, onEvent, { capture: true, passive: true });
  }

  return () => {
    for (const event of inputEvents) {
      target.removeEventListener(event, onEvent, true);
    }
  };
}
