export type Scene = {
  id: string;
  number: string;
  description: string;
  time: string;
};
export type Cast = {
  id: string;
  name: string;
  character: string;
  callTime: string;
};
export type Sheet = {
  version: 1;
  title: string;
  date: string;
  location: string;
  address?: string;
  callTime: string;
  notes: string;
  scenes: Scene[];
  cast: Cast[];
};

export type TimelineItem = {
  id: string;
  kind: "scene" | "cast";
  time: string;
  title: string;
  detail: string;
};

export const STORAGE_KEY = "calltime.draft.v1";

export function createEntryId(): string {
  // Unlike randomUUID, getRandomValues also works on HTTP local-network previews.
  const values = globalThis.crypto.getRandomValues(new Uint32Array(4));
  return Array.from(values, value => value.toString(16).padStart(8, "0")).join("");
}

export function blankSheet(): Sheet {
  return {
    version: 1,
    title: "",
    date: "",
    location: "",
    address: "",
    callTime: "",
    notes: "",
    scenes: [],
    cast: [],
  };
}

export function exampleSheet(): Sheet {
  return {
    version: 1,
    title: "A quiet morning",
    date: "2026-12-15",
    location: "The Glasshouse Studio, Kochi",
    callTime: "07:00",
    notes:
      "Please arrive 10 minutes before your call. Breakfast and coffee at base camp. Bring a water bottle. Keep phones silent on set.",
    scenes: [
      {
        id: "sample-s1",
        number: "01",
        description: "INT. KITCHEN — The first cup of coffee.",
        time: "08:00",
      },
      {
        id: "sample-s2",
        number: "02",
        description: "EXT. COURTYARD — An unexpected visitor.",
        time: "09:30",
      },
      {
        id: "sample-s3",
        number: "03A",
        description: "INT. LIVING ROOM — A conversation left unfinished.",
        time: "11:00",
      },
      {
        id: "sample-s4",
        number: "04",
        description: "EXT. TERRACE — The city wakes up.",
        time: "14:00",
      },
    ],
    cast: [
      {
        id: "sample-c1",
        name: "Maya Nair",
        character: "Anya",
        callTime: "07:00",
      },
      {
        id: "sample-c2",
        name: "Arjun Menon",
        character: "Dev",
        callTime: "07:30",
      },
      {
        id: "sample-c3",
        name: "Leela Thomas",
        character: "Amma",
        callTime: "10:00",
      },
    ],
  };
}

export function timeline(sheet: Sheet): TimelineItem[] {
  const items: TimelineItem[] = [
    ...sheet.scenes.map((scene) => ({
      id: scene.id,
      kind: "scene" as const,
      time: scene.time,
      title: scene.number ? `Scene ${scene.number}` : "Untitled scene",
      detail: scene.description,
    })),
    ...sheet.cast.map((person) => ({
      id: person.id,
      kind: "cast" as const,
      time: person.callTime,
      title: person.name || "Unnamed cast member",
      detail: person.character,
    })),
  ];
  return items.sort((a, b) =>
    (a.time || "99:99").localeCompare(b.time || "99:99"),
  );
}

function validTime(value: unknown): boolean {
  return (
    typeof value === "string" &&
    (value === "" || /^([01]\d|2[0-3]):[0-5]\d$/.test(value))
  );
}

function validDate(value: unknown): boolean {
  if (value === "") return true;
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value))
    return false;
  const date = new Date(`${value}T12:00:00Z`);
  return (
    !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function textFields(value: Record<string, unknown>, fields: string[]): boolean {
  return fields.every(
    (field) =>
      typeof value[field] === "string" &&
      (value[field] as string).length <= 5000,
  );
}

export function validateSheet(value: unknown): value is Sheet {
  if (
    !isRecord(value) ||
    value.version !== 1 ||
    !textFields(value, ["title", "location", "notes"]) ||
    (value.address !== undefined && !textFields(value, ["address"])) ||
    !validDate(value.date) ||
    !validTime(value.callTime) ||
    !Array.isArray(value.scenes) ||
    !Array.isArray(value.cast) ||
    value.scenes.length > 200 ||
    value.cast.length > 200
  )
    return false;
  const scenesValid = value.scenes.every(
    (scene) =>
      isRecord(scene) &&
      textFields(scene, ["id", "number", "description"]) &&
      validTime(scene.time),
  );
  const castValid = value.cast.every(
    (person) =>
      isRecord(person) &&
      textFields(person, ["id", "name", "character"]) &&
      validTime(person.callTime),
  );
  if (!scenesValid || !castValid) return false;
  const ids = [...value.scenes, ...value.cast].map((item) => item.id);
  return (
    ids.every((id) => typeof id === "string" && id.length > 0) &&
    new Set(ids).size === ids.length
  );
}

export function encodeSheet(sheet: Sheet): string {
  const bytes = new TextEncoder().encode(JSON.stringify(sheet));
  return btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(""))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
}

export function decodeSheet(encoded: string): Sheet | null {
  try {
    if (encoded.length > 100_000) return null;
    const binary = atob(encoded.replaceAll("-", "+").replaceAll("_", "/"));
    const parsed: unknown = JSON.parse(
      new TextDecoder().decode(
        Uint8Array.from(binary, (char) => char.charCodeAt(0)),
      ),
    );
    return validateSheet(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function formatTime(time: string): string {
  if (!time) return "TBC";
  const [hours, minutes] = time.split(":").map(Number);
  return `${String(hours % 12 || 12).padStart(2, "0")}:${String(minutes).padStart(2, "0")} ${hours < 12 ? "AM" : "PM"}`;
}

export function formatDate(
  date: string,
  options?: Intl.DateTimeFormatOptions,
): string {
  if (!date) return "Date to be confirmed";
  return new Intl.DateTimeFormat(
    "en-GB",
    options ?? {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    },
  ).format(new Date(`${date}T12:00:00`));
}
