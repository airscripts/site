const MONTH = new Intl.DateTimeFormat("en", { month: "long", year: "numeric", timeZone: "UTC" });

/** The month of DATE, such as 2026-12-30, in words. It stands apart from the posts, because pages
 * that only need a month would otherwise load every post. */
export function month(date: string): string {
  return MONTH.format(new Date(`${date}T00:00:00Z`));
}
