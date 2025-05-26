// utils/datetime.js
export function normalizeDateToUTC(input) {
  if (!input) return null;

  const date = new Date(input);

  if (isNaN(date.getTime())) {
    throw new Error(`Invalid date: ${input}`);
  }

  // Return ISO string (always UTC)
  return date.toISOString(); // e.g., "2025-05-09T20:00:00.000Z"
}

