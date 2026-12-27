import { ITEM_PER_PAGE } from "../settings";

function rename(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(rename);
  if (value && Object.getPrototypeOf(value) === Object.prototype) {
    return Object.fromEntries(
      Object.entries(value).map(([key, v]) => [
        key === "_id" ? "id" : key,
        rename(v),
      ]),
    );
  }
  return value;
}

/** Turns `.lean()` results into plain objects with `id` instead of `_id`. */
export function toPlain<T>(value: unknown): T {
  return rename(value) as T;
}

/** Case-insensitive "contains" filter that treats the input literally. */
export function contains(value: string) {
  return {
    $regex: value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
    $options: "i",
  };
}

export function parsePage(page: string | undefined) {
  const p = Math.max(1, Math.floor(Number(page)) || 1);
  return { p, skip: ITEM_PER_PAGE * (p - 1) };
}

/** Numeric id from a URL; -1 (matches nothing) when it isn't a number. */
export function parseId(value: string) {
  const id = Number(value);
  return Number.isInteger(id) ? id : -1;
}
