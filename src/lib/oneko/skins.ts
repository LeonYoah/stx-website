import blueFrostSheet from "./skin-blue-frost.json";
import skinIds from "./skin-ids.json";
import { SKIN_CATALOG } from "./skin-catalog";

export type OnekoSkin = keyof typeof blueFrostSheet;

type AvailableSkin = Extract<(typeof SKIN_CATALOG)[number], { id: OnekoSkin }>;

const installed = new Set<string>(skinIds);

/** Only expose the Blue Frost coat bundled in this installation. */
export const ONEKO_SKINS = SKIN_CATALOG.filter((entry): entry is AvailableSkin =>
  isOnekoSkin(entry.id),
);

export function isOnekoSkin(value: unknown): value is OnekoSkin {
  return typeof value === "string" && installed.has(value);
}

const source = blueFrostSheet["blue-frost"];

export function getSkinSource(_skin: OnekoSkin = "blue-frost"): string {
  return source;
}

export async function loadSkinSource(_skin: OnekoSkin = "blue-frost"): Promise<string> {
  return source;
}
