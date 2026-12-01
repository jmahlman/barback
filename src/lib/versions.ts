/**
 * Barback's version numbers, and comparing them.
 *
 * Releases are numbered by date: YYYY.MDD.N. The year, then the month and
 * day written as one number, then a counter for that day starting at 0.
 * 1 December 2026's first release is 2026.1201.0; a second that day is
 * 2026.1201.1.
 *
 * The month has no leading zero (5 January is 2027.105.0, not 2027.0105.0)
 * because these are semver, which npm, the Docker image tags and the update
 * check all require, and semver forbids leading zeros. The day always keeps
 * its two digits, so the numbers still sort in date order: 930 (30 September)
 * comes before 1001 (1 October), and 111 (11 January) before 1101
 * (1 November).
 *
 * Pure, so it can be tested without a database.
 */

/** The version for a release made on `date`, given the tags that already exist. */
export function nextVersion(date: Date, existingTags: readonly string[]): string {
  const year = date.getFullYear();
  const day = (date.getMonth() + 1) * 100 + date.getDate();
  const prefix = `${year}.${day}.`;

  let next = 0;
  for (const tag of existingTags) {
    const version = tag.replace(/^v/, "");
    if (!version.startsWith(prefix)) continue;
    const counter = Number(version.slice(prefix.length));
    // A pre-release ("2026.1201.0-rc.1") does not use up its number.
    if (Number.isInteger(counter) && counter >= next) next = counter + 1;
  }
  return `${prefix}${next}`;
}

/**
 * Compare two dotted version strings.
 * Returns > 0 when `a` is newer. Pre-release suffixes sort before the
 * release they lead to, so 1.2.0-rc.1 is older than 1.2.0. Date versions
 * compare correctly against the 0.x versions that came before them.
 */
export function compareVersions(a: string, b: string): number {
  const split = (v: string) => {
    const [core, pre] = v.replace(/^v/, "").split("-", 2);
    return {
      parts: core.split(".").map((n) => Number.parseInt(n, 10) || 0),
      pre: pre ?? null,
    };
  };
  const left = split(a);
  const right = split(b);

  const length = Math.max(left.parts.length, right.parts.length);
  for (let i = 0; i < length; i += 1) {
    const diff = (left.parts[i] ?? 0) - (right.parts[i] ?? 0);
    if (diff !== 0) return diff;
  }

  if (left.pre && !right.pre) return -1;
  if (!left.pre && right.pre) return 1;
  if (left.pre && right.pre) return left.pre.localeCompare(right.pre);
  return 0;
}
