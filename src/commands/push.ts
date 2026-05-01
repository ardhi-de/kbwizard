import fs from "fs-extra";
import path from "node:path";
import dotenv from "dotenv";
import {
  createCard,
  createChecklist,
  createChecklistItem,
} from "../lib/kan-api.js";
// import { validateSyncedSettings, type Settings } from "../lib/settings.js";
import { loadSyncedSettings, type Settings } from "../lib/settings.js";

const OUTBOX_DIR = ".kbwizard/outbox";

type CardFile = {
  title: string;
  description?: string;
  listKey: string;
  labelKeys?: string[];
  memberKeys?: string[];
  memberPublicIds?: string[];
  position?: "start" | "end";
  dueDate?: string | null;
  checklist?: {
    name: string;
    items: string[];
  };
};

export async function pushCommand(fileName?: string) {
  dotenv.config({ path: ".env.local" });

  const token = process.env.KAN_TOKEN;
  if (!token) {
    throw new Error("Missing KAN_TOKEN in .env.local. Run: kbwizard init");
  }

  if (!(await fs.pathExists(OUTBOX_DIR))) {
    await fs.ensureDir(OUTBOX_DIR);
  }

  const settings = await loadSyncedSettings();

  if (fileName) {
    const filePath = await resolveCardFile(fileName);
    await pushOneFile(token, settings, filePath);
    return;
  }

  const files = await fs.readdir(OUTBOX_DIR);
  const jsonFiles = files.filter((file) => file.endsWith(".json"));

  if (!jsonFiles.length) {
    console.log("No card files found in .kbwizard/outbox");
    return;
  }

  for (const file of jsonFiles) {
    const filePath = path.join(OUTBOX_DIR, file);
    await pushOneFile(token, settings, filePath);
  }
}

async function pushOneFile(
  token: string,
  settings: Settings,
  filePath: string,
) {
  const cardFile = (await fs.readJson(filePath)) as CardFile;

  const payload = mapCardFileToPayload(settings, cardFile);

  const card = await createCard(token, payload);

  console.log(`Created card: ${card.publicId}`);
  console.log(`Source file: ${filePath}`);

  if (cardFile.checklist?.items?.length) {
    const checklist = await createChecklist(token, {
      cardPublicId: card.publicId,
      name: cardFile.checklist.name || "To Do",
    });

    console.log(`Created checklist: ${checklist.publicId}`);

    for (const itemTitle of cardFile.checklist.items) {
      const item = await createChecklistItem(token, {
        checklistPublicId: checklist.publicId,
        title: itemTitle,
      });

      console.log(`Created checklist item: ${item.publicId} - ${itemTitle}`);
    }
  }
}

function mapCardFileToPayload(settings: Settings, cardFile: CardFile) {
  const listPublicId = settings.lists[cardFile.listKey];

  if (!listPublicId) {
    throw new Error(
      `Unknown listKey "${cardFile.listKey}". Available: ${Object.keys(settings.lists).join(", ")}`,
    );
  }

  const labelPublicIds = (cardFile.labelKeys ?? []).map((key) => {
    const labelPublicId = settings.labels[key];

    if (!labelPublicId) {
      throw new Error(
        `Unknown labelKey "${key}". Available: ${Object.keys(settings.labels).join(", ")}`,
      );
    }

    return labelPublicId;
  });

  const memberPublicIdsFromKeys = (cardFile.memberKeys ?? []).map((key) => {
    const memberPublicId = settings.members[key];

    if (!memberPublicId) {
      throw new Error(
        `Unknown memberKey "${key}". Available: ${Object.keys(settings.members).join(", ")}`,
      );
    }

    return memberPublicId;
  });

  return {
    title: cardFile.title,
    description: cardFile.description ?? "",
    listPublicId,
    labelPublicIds,
    memberPublicIds: [
      ...memberPublicIdsFromKeys,
      ...(cardFile.memberPublicIds ?? []),
    ],
    position: cardFile.position ?? "end",
    dueDate: cardFile.dueDate ?? null,
  };
}

async function resolveCardFile(fileName: string) {
  const directPath = path.resolve(fileName);

  if (await fs.pathExists(directPath)) {
    return directPath;
  }

  const normalizedName = fileName.endsWith(".json")
    ? fileName
    : `${fileName}.json`;
  const outboxPath = path.resolve(OUTBOX_DIR, normalizedName);

  if (await fs.pathExists(outboxPath)) {
    return outboxPath;
  }

  throw new Error(`Card file not found: ${fileName}`);
}
