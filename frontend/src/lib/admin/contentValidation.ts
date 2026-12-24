const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const HTTPS_URL_REGEX = /^https:\/\/[^\s]+$/i;

export function isValidUuid(value: string): boolean {
  return UUID_REGEX.test(value.trim());
}

export function isValidTitle(value: string): boolean {
  const trimmed = value.trim();
  return trimmed.length >= 1 && trimmed.length <= 200;
}

export function isValidDescription(value: string): boolean {
  return value.length <= 4000;
}

export function isValidSlug(value: string): boolean {
  const trimmed = value.trim();
  return trimmed.length >= 1 && trimmed.length <= 200 && SLUG_REGEX.test(trimmed);
}

export function toSlug(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function isValidHttpsUrl(value: string): boolean {
  const trimmed = value.trim();
  return trimmed.length <= 2048 && HTTPS_URL_REGEX.test(trimmed);
}

export function parseDisplayOrder(value: unknown, fallback = 0): number | null {
  if (value === undefined || value === null || value === "") {
    return fallback;
  }
  const num = typeof value === "number" ? value : Number(value);
  if (!Number.isInteger(num) || num < -100000 || num > 100000) {
    return null;
  }
  return num;
}

export function parseGrade(value: unknown): number | null | "invalid" {
  if (value === undefined || value === null || value === "") {
    return null;
  }
  const num = typeof value === "number" ? value : Number(value);
  if (!Number.isInteger(num) || num < 5 || num > 12) {
    return "invalid";
  }
  return num;
}

/**
 * Parses a datetime-local string (assumed IST +05:30) or ISO timestamp with timezone
 * into a UTC ISO-8601 string. Returns null when empty, or "invalid" on parse error.
 */
export function parseIstDateTimeToUtcIso(value: unknown): string | null | "invalid" {
  if (value === undefined || value === null) return null;
  if (typeof value !== "string") return "invalid";

  const trimmed = value.trim();
  if (!trimmed) return null;

  // datetime-local format: YYYY-MM-DDTHH:mm or YYYY-MM-DDTHH:mm:ss (no offset -> treat as IST)
  const hasOffset = /(?:Z|[+-]\d{2}:\d{2})$/i.test(trimmed);
  const normalized = hasOffset ? trimmed : `${trimmed}+05:30`;
  const parsed = new Date(normalized);

  if (Number.isNaN(parsed.getTime())) {
    return "invalid";
  }

  return parsed.toISOString();
}

export function mapPostgresError(
  error: { code?: string; message?: string },
  entityLabel: string
): { status: number; error: string } {
  switch (error.code) {
    case "23505":
      return { status: 409, error: `${entityLabel} already exists.` };
    case "23503":
      return {
        status: 409,
        error: `Cannot delete ${entityLabel.toLowerCase()} because it is in use; archive it instead.`,
      };
    case "23514":
      return {
        status: 400,
        error: error.message || `Invalid ${entityLabel.toLowerCase()} data.`,
      };
    case "42501":
      return { status: 403, error: "Not allowed." };
    default:
      return {
        status: 500,
        error: error.message || `Failed to save ${entityLabel.toLowerCase()}.`,
      };
  }
}
