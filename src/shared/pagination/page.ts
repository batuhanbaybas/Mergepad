import { z } from "zod";

/** One screenful from the provider. */
export interface Page<T> {
  items: T[];
  hasNext: boolean;
}

export function pageSchema<T extends z.ZodType>(item: T) {
  return z.object({ items: z.array(item), hasNext: z.boolean() });
}
