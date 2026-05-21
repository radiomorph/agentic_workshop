type ClassValue = string | number | boolean | null | undefined | ClassValue[];

/**
 * Joins truthy class-name values into a single space-separated string.
 *
 * Accepts strings, numbers, booleans, null/undefined (skipped), and nested
 * arrays of the same. Falsy entries are dropped so callers can write
 * conditional class lists inline (e.g. `cn('base', active && 'is-active')`).
 *
 * @param classes - Class fragments to merge.
 * @returns A single class string suitable for the `className` prop.
 */
export function cn(...classes: ClassValue[]): string {
  const out: string[] = [];
  for (const c of classes) {
    if (!c) continue;
    if (Array.isArray(c)) {
      const inner = cn(...c);
      if (inner) out.push(inner);
    } else {
      out.push(String(c));
    }
  }
  return out.join(' ');
}
