import fs from "fs-extra";

export const SETTINGS_FILE = ".kbwizard/settings.json";

export type Settings = {
  workspacePublicId: string;
  board: null | {
    publicId: string;
    name: string;
  };
  lists: Record<string, string>;
  labels: Record<string, string>;
  members: Record<string, string>;
};

export async function loadSettings() {
  if (!(await fs.pathExists(SETTINGS_FILE))) {
    throw new Error("Missing .kbwizard/settings.json. Run: kbwizard init");
  }

  return (await fs.readJson(SETTINGS_FILE)) as Settings;
}

export async function loadSyncedSettings() {
  const settings = await loadSettings();
  validateSyncedSettings(settings);
  return settings;
}

export function validateSyncedSettings(settings: Settings) {
  const problems: string[] = [];

  if (!settings.workspacePublicId) {
    problems.push("workspacePublicId is missing");
  }

  if (!settings.board?.publicId) {
    problems.push("board is not selected");
  }

  if (!settings.lists || Object.keys(settings.lists).length === 0) {
    problems.push("lists are empty");
  }

  if (!settings.labels || Object.keys(settings.labels).length === 0) {
    problems.push("labels are empty");
  }

  if (problems.length > 0) {
    throw new Error(
      [
        "Kan board config is not synced.",
        "",
        ...problems.map((problem) => `- ${problem}`),
        "",
        "Run: kbwizard sync",
      ].join("\n"),
    );
  }
}
