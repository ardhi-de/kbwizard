import readline from "node:readline";

export function createPromptContext() {
  const controller = new AbortController();

  const onKeypress = (_str: string, key: readline.Key) => {
    if (key.name === "escape") {
      controller.abort();
    }
  };

  readline.emitKeypressEvents(process.stdin);

  if (process.stdin.isTTY) {
    process.stdin.setRawMode(true);
  }

  process.stdin.on("keypress", onKeypress);

  return {
    context: {
      signal: controller.signal,
    },
    cleanup() {
      process.stdin.off("keypress", onKeypress);

      if (process.stdin.isTTY) {
        process.stdin.setRawMode(false);
      }
    },
  };
}
