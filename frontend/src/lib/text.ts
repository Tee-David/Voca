/**
 * The value when it is text that isn't empty, and null otherwise.
 *
 * Use it on everything that comes from a request body before it reaches the
 * database. JSON can hold an object where we expect text, and Prisma reads an
 * object as a search instead of a value.
 */
export function asText(value: unknown, maxLength = 1024): string | null {
  return typeof value === "string" && value.length > 0 && value.length <= maxLength
    ? value
    : null;
}
