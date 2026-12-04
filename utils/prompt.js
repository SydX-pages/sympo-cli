import readline from "node:readline/promises";

export const isInteractive = () =>
  Boolean(process.stdin.isTTY && process.stdout.isTTY);

export const withPrompt = async (callback) => {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  try {
    return await callback(rl);
  } finally {
    rl.close();
  }
};

export const ask = async (rl, question, fallback = "") => {
  const suffix = fallback ? ` [${fallback}]` : "";
  const answer = (await rl.question(`${question}${suffix}: `)).trim();

  return answer || fallback;
};

export const confirm = async (question, fallback = false) => {
  if (!isInteractive()) {
    return fallback;
  }

  return withPrompt(async (rl) => {
    const answer = (await rl.question(`${question} `)).trim().toLowerCase();

    if (!answer) {
      return fallback;
    }

    return ["y", "yes"].includes(answer);
  });
};
