/**
 * Describes a set of weekdays compactly: "Every day", "Mon – Fri", "Sat, Sun" or "Mon, Wed – Fri".
 *
 * @param days day numbers (0 = Sunday) in display order
 * @param dayNames locale day names indexed by day number (0 = Sunday)
 */
export function formatDays(days: readonly number[], dayNames: readonly string[]): string {
  if (days.length === 7) {
    return 'Every day';
  }
  const runs: number[][] = [];
  for (const day of days) {
    const run = runs[runs.length - 1];
    if (run && (run[run.length - 1] + 1) % 7 === day) {
      run.push(day);
    } else {
      runs.push([day]);
    }
  }
  return runs
    .map((run) =>
      run.length >= 3
        ? `${dayNames[run[0]]} – ${dayNames[run[run.length - 1]]}`
        : run.map((day) => dayNames[day]).join(', '),
    )
    .join(', ');
}
