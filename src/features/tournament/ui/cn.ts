import { twMerge } from "tailwind-merge";

type ClassValue = string | false | null | undefined;

/** Join class names, dropping falsy values and resolving Tailwind conflicts (last one wins). */
export function cn(...parts: ClassValue[]): string {
  return twMerge(parts.filter(Boolean).join(" "));
}
