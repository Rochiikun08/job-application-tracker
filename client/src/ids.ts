// Returns a positive whole number, or null. URL values are user input,
// so check them the same way the server does.
export function parseId(value: string | undefined): number | null {
    if (!value || !/^\d+$/.test(value)) return null;
    const id = Number(value);
    return Number.isSafeInteger(id) && id > 0 ? id : null;
  }