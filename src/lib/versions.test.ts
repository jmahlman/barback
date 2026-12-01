import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { compareVersions, nextVersion } from "@/lib/versions";

/** Midday local time, so no time zone can tip it into another date. */
const on = (year: number, month: number, day: number) => new Date(year, month - 1, day, 12);

/** What npm and Docker accept: three numbers, none with a leading zero. */
const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

describe("nextVersion", () => {
  test("the first release of a day is .0", () => {
    assert.equal(nextVersion(on(2026, 12, 1), ["v0.4.2"]), "2026.1201.0");
  });

  test("a second release that day counts up", () => {
    assert.equal(nextVersion(on(2026, 12, 1), ["v0.4.2", "v2026.1201.0"]), "2026.1201.1");
    assert.equal(
      nextVersion(on(2026, 12, 1), ["v2026.1201.0", "v2026.1201.1", "v2026.1130.4"]),
      "2026.1201.2",
    );
  });

  test("a new day starts again at .0", () => {
    assert.equal(nextVersion(on(2026, 12, 2), ["v2026.1201.0", "v2026.1201.1"]), "2026.1202.0");
  });

  test("a pre-release does not use up its number", () => {
    assert.equal(nextVersion(on(2026, 12, 1), ["v2026.1201.0-rc.1"]), "2026.1201.0");
  });

  test("never has a leading zero, so npm and Docker accept it", () => {
    for (const [month, day] of [[1, 5], [9, 30], [10, 1], [12, 31]]) {
      const version = nextVersion(on(2027, month, day), []);
      assert.match(version, SEMVER, version);
    }
    assert.equal(nextVersion(on(2027, 1, 5), []), "2027.105.0");
  });
});

describe("compareVersions", () => {
  test("a date version is newer than the 0.x versions before it", () => {
    assert.ok(compareVersions("2026.1201.0", "0.4.2") > 0);
    assert.ok(compareVersions("v2026.1201.0", "v0.4.2") > 0);
  });

  test("versions sort in date order across month boundaries", () => {
    const dates: [number, number][] = [
      [1, 5], [1, 11], [1, 31], [9, 30], [10, 1], [11, 1], [12, 31],
    ];
    const versions = dates.map(([m, d]) => nextVersion(on(2027, m, d), []));
    const sorted = [...versions].sort(compareVersions);
    assert.deepEqual(sorted, versions);
  });

  test("a later release the same day is newer", () => {
    assert.ok(compareVersions("2026.1201.1", "2026.1201.0") > 0);
  });

  test("a new year is newer than the end of the last", () => {
    assert.ok(compareVersions("2027.105.0", "2026.1231.3") > 0);
  });

  test("a pre-release is older than its release", () => {
    assert.ok(compareVersions("2026.1201.0-rc.1", "2026.1201.0") < 0);
    assert.equal(compareVersions("1.2.0", "v1.2.0"), 0);
  });
});
