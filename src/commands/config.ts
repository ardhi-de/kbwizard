import { loadSyncedSettings } from "../lib/settings.js";

export async function configCommand() {
  const settings = await loadSyncedSettings();
  console.log(JSON.stringify(settings, null, 2));
}
