import crypto from "node:crypto";
import type { DatabaseSync } from "node:sqlite";

// Exclude visually ambiguous characters (0, O, 1, I, L)
const CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

function randomChars(length: number): string {
  const bytes = crypto.randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i++) {
    out += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return out;
}

/**
 * Builds a clean 3-letter prefix from a department name.
 * Examples:
 *  "Computer Science" -> "CSC"
 *  "Mechanical Engineering" -> "MEE"
 *  "Economics" -> "ECO"
 */
function abbreviateDepartment(department: string): string {
  const words = department
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, "")
    .split(/\s+/)
    .filter(Boolean);

  if (words.length === 0) return "CLS";
  if (words.length === 1) {
    return words[0].slice(0, 3).padEnd(3, "X");
  }
  if (words.length === 2) {
    const first = words[0];
    const second = words[1];
    // Common academic pattern like "Computer Science" -> "CSC"
    if (first.startsWith("COMP") && second.startsWith("SCI")) return "CSC";
    return (first.slice(0, 2) + second[0]).slice(0, 3);
  }
  return words
    .slice(0, 3)
    .map((w) => w[0])
    .join("");
}

function normalizeLevel(level: string): string {
  const digits = level.replace(/[^0-9]/g, "");
  if (digits.length >= 3) return digits.slice(0, 3);
  if (digits.length > 0) return digits;
  return level
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 3) || "100";
}

export function generateClassCode(department: string, level: string): string {
  const deptPrefix = abbreviateDepartment(department);
  const lvlPart = normalizeLevel(level);
  const suffix = randomChars(3);
  return `${deptPrefix}${lvlPart}-${suffix}`;
}

export function generateUniqueClassCode(
  db: DatabaseSync,
  department: string,
  level: string
): string {
  const checkStmt = db.prepare(
    "SELECT 1 FROM classes WHERE class_code = ? LIMIT 1"
  );

  for (let attempt = 0; attempt < 15; attempt++) {
    const candidate = generateClassCode(department, level);
    const existing = checkStmt.get(candidate);
    if (!existing) {
      return candidate;
    }
  }

  return `${abbreviateDepartment(department)}${normalizeLevel(level)}-${randomChars(5)}`;
}

export function generateReceiptCode(): string {
  return `CF-${randomChars(4)}-${randomChars(4)}`;
}
