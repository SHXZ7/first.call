export type ImportedScene = { number: string; description: string; time: string };
export const MAX_IMPORT_SCENES: number;
export const MAX_IMPORT_TEXT: number;
export function validateImportedScenes(value: unknown): ImportedScene[];
export function parseSceneText(text: string): ImportedScene[];
