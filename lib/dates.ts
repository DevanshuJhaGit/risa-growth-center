// Date helpers shared by the server and the browser. Dates are "YYYY-MM-DD" strings.
export const EVENT_START = "2025-04-12";
export const addDays = (d: string, n: number) => new Date(Date.parse(d + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);

// Default task deadline: before the event, a week out but no later than the day before the event;
// after the event starts, two weeks out (the work is for the next edition).
export function defaultDeadline(asOf: string, eventDay = EVENT_START) {
  if (asOf >= eventDay) return addDays(asOf, 14);
  const week = addDays(asOf, 7), lastDay = addDays(eventDay, -1);
  return week <= lastDay ? week : lastDay > asOf ? lastDay : addDays(asOf, 1);
}
