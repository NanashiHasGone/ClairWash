export function parseWeightInput(input: string): number | null {
  const trimmed = input.trim().replace(/\s/g, "");

  if (trimmed.length === 0) {
    return null;
  }

  const normalized = trimmed.includes(",")
    ? trimmed.replace(/\./g, "").replace(",", ".")
    : trimmed;

  if (!/^\d+(\.\d+)?$/.test(normalized)) {
    return null;
  }

  const value = Number(normalized);

  return Number.isFinite(value) && value > 0 ? value : null;
}
