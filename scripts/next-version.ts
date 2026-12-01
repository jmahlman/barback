/**
 * Prints the version for a release made today: YYYY.MDD.N.
 * See src/lib/versions.ts for the format and why it is shaped that way.
 *
 *   npm version "$(npm run -s version:next)"
 */
import { execFileSync } from "node:child_process";
import { nextVersion } from "../src/lib/versions";

const tags = execFileSync("git", ["tag", "--list", "v*"], { encoding: "utf8" })
  .split("\n")
  .filter(Boolean);

console.log(nextVersion(new Date(), tags));
