import type { Field } from "./document-types";

export const LOW_CONFIDENCE_THRESHOLD = 0.7;

export function normalizeField<T>(field: Field<T>): Field<T> {
  if (
    field.status === "FOUND" &&
    field.confidence < LOW_CONFIDENCE_THRESHOLD
  ) {
    return {
      ...field,
      status: "UNCERTAIN",
    };
  }

  return field;
}

export function normalizeFields<T extends Record<string, unknown>>(
  fields: T,
): T {
  const result: Record<string, unknown> = { ...fields };

  for (const key of Object.keys(result)) {
    const value = result[key];

    if (
      value &&
      typeof value === "object" &&
      "status" in value &&
      "confidence" in value
    ) {
      result[key] = normalizeField(
        value as Field<unknown>,
      );
    }
  }

  return result as T;
}