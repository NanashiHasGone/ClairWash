import { parseWeightInput } from "./number-input";

/**
 * React Hook Form applies `setValueAs` to both DOM strings and values passed to
 * `reset`, so the parser must accept booleans coming from stored entities.
 */
export function parseBooleanInput(value: unknown): boolean {
  return value === true || value === "true";
}

export function parseNumericInput(value: unknown): number {
  if (typeof value === "number") {
    return value;
  }

  return parseWeightInput(String(value)) ?? Number.NaN;
}
