import { select } from "@inquirer/prompts";
import { createPromptContext } from "../lib/prompt-context.js";
import fs from "fs-extra";
import dotenv from "dotenv";
import { getWorkspaceBoards, type KanBoard } from "../lib/kan-api.js";
import type { Settings } from "../lib/settings.js";

const SETTINGS_FILE = ".kbwizard/settings.json";

function normalizeKey(name: string) {
  return name
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "_")
    .replace(/^_+|_+$/g, "");
}

function boardToSettings(current: Settings, board: KanBoard): Settings {
  const lists: Record<string, string> = {};
  const labels: Record<string, string> = {};
  const members: Record<string, string> = {};

  for (const list of board.lists ?? []) {
    lists[normalizeKey(list.name)] = list.publicId;
  }

  for (const label of board.labels ?? []) {
    labels[normalizeKey(label.name)] = label.publicId;
  }

  for (const member of board.workspace?.members ?? []) {
    const name = member.user?.name || member.email || member.publicId;
    members[normalizeKey(name)] = member.publicId;
  }

  return {
    ...current,
    board: {
      publicId: board.publicId,
      name: board.name,
    },
    lists,
    labels,
    members,
  };
}

export async function syncCommand() {
  dotenv.config({ path: ".env.local" });

  const token = process.env.KAN_TOKEN;
  if (!token) {
    throw new Error("Missing KAN_TOKEN in .env. Run: kbwizard init");
  }

  if (!(await fs.pathExists(SETTINGS_FILE))) {
    throw new Error("Missing .kbwizard/settings.json. Run: kbwizard init");
  }

  const settings = (await fs.readJson(SETTINGS_FILE)) as Settings;

  console.log("Fetching boards...");

  const boards = await getWorkspaceBoards(token, settings.workspacePublicId);

  if (!boards.length) {
    throw new Error("No boards found for workspace.");
  }

  const prompt = createPromptContext();

  let selectedBoardPublicId: string;

  try {
    selectedBoardPublicId = await select(
      {
        message: "Choose board:",
        choices: boards.map((board) => ({
          name: board.name,
          value: board.publicId,
        })),
      },
      prompt.context,
    );
  } finally {
    prompt.cleanup();
  }

  const board = boards.find((item) => item.publicId === selectedBoardPublicId);

  if (!board) {
    throw new Error("Selected board not found.");
  }

  const nextSettings = boardToSettings(settings, board);

  await fs.writeJson(SETTINGS_FILE, nextSettings, { spaces: 2 });

  console.log(`Synced board: ${board.name}`);
  console.log(`Lists: ${Object.keys(nextSettings.lists).length}`);
  console.log(`Labels: ${Object.keys(nextSettings.labels).length}`);
  console.log(`Members: ${Object.keys(nextSettings.members).length}`);
}
