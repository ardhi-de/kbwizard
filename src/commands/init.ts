import { input, password } from "@inquirer/prompts";
import fs from "fs-extra";
import path from "node:path";

const KBWIZARD_DIR = ".kbwizard";
const SETTINGS_FILE = ".kbwizard/settings.json";
const ENV_FILE = ".env.local";
const GITIGNORE_FILE = ".gitignore";

type Settings = {
  workspacePublicId: string;
  board: null | {
    publicId: string;
    name: string;
  };
  lists: Record<string, string>;
  labels: Record<string, string>;
  members: Record<string, string>;
};

async function upsertEnvValue(key: string, value: string) {
  let content = "";

  if (await fs.pathExists(ENV_FILE)) {
    content = await fs.readFile(ENV_FILE, "utf8");
  }

  const line = `${key}=${value}`;
  const regex = new RegExp(`^${key}=.*$`, "m");

  if (regex.test(content)) {
    content = content.replace(regex, line);
  } else {
    content = content.trimEnd();
    content += content ? `\n${line}\n` : `${line}\n`;
  }

  await fs.writeFile(ENV_FILE, content);
}

async function ensureGitignoreHasEnv() {
  let content = "";

  if (await fs.pathExists(GITIGNORE_FILE)) {
    content = await fs.readFile(GITIGNORE_FILE, "utf8");
  }

  const lines = content.split(/\r?\n/).map((line) => line.trim());

  if (!lines.includes(".env.local")) {
    content = content.trimEnd();
    content += content ? "\n.env.local\n" : ".env.local\n";
    await fs.writeFile(GITIGNORE_FILE, content);
  }
}

async function createDefaultCardTemplate() {
  const templateFile = ".kbwizard/card-template.json";

  if (await fs.pathExists(templateFile)) {
    return;
  }

  const defaultTemplate = {
    title: "TODO: Card title",
    description: "## Summary\nTODO\n\n## Details\nTODO\n\n## Notes\nTODO",
    listKey: "to_do",
    labelKeys: [],
    memberKeys: [],
    position: "end",
    dueDate: null,
    checklist: {
      name: "To Do",
      items: ["Define task", "Work on task", "Review result", "Mark as done"],
    },
  };

  await fs.writeJson(templateFile, defaultTemplate, { spaces: 2 });
}

export async function initCommand() {
  const token = await password({
    message: "Kan API key:",
    mask: "*",
    validate: (value) => {
      if (!value.trim()) return "API key is required";
      return true;
    },
  });

  const workspacePublicId = await input({
    message: "Workspace public ID:",
    validate: (value) => {
      if (!value.trim()) return "Workspace public ID is required";
      return true;
    },
  });

  await fs.ensureDir(KBWIZARD_DIR);
  await fs.ensureDir(".kbwizard/outbox");

  const settings: Settings = {
    workspacePublicId: workspacePublicId.trim(),
    board: null,
    lists: {},
    labels: {},
    members: {},
  };

  await upsertEnvValue("KAN_TOKEN", token.trim());
  await ensureGitignoreHasEnv();
  await fs.writeJson(path.resolve(SETTINGS_FILE), settings, { spaces: 2 });
  await createDefaultCardTemplate();

  console.log("Created .kbwizard/settings.json");
  console.log("Created .kbwizard/card-template.json");
  console.log("Created .kbwizard/outbox/");
  console.log("Saved KAN_TOKEN to .env.local");
  console.log("Added .env.local to .gitignore");
  console.log("Next: run kbwizard sync");
}
