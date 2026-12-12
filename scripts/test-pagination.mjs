import assert from "node:assert/strict";
import test from "node:test";
import {
  buildPageHref,
  buildPaginationRange,
  clampPage,
} from "../src/lib/pagination.ts";

function assertValidRange(items, totalPages) {
  const nums = items.filter((item) => typeof item === "number");
  for (let i = 0; i < nums.length; i += 1) {
    assert.ok(nums[i] >= 1 && nums[i] <= totalPages);
    if (i > 0) {
      assert.ok(
        nums[i] > nums[i - 1],
        `Duplicate or unsorted in ${JSON.stringify(items)}`,
      );
    }
  }
  for (let i = 0; i < items.length; i += 1) {
    if (items[i] === "ellipsis") {
      const prev = items[i - 1];
      const next = items[i + 1];
      assert.equal(typeof prev, "number");
      assert.equal(typeof next, "number");
      assert.ok(
        next - prev > 2,
        `Single-page ellipsis found in ${JSON.stringify(items)}`,
      );
    }
  }
  assert.equal(nums[0], 1);
  assert.equal(nums[nums.length - 1], totalPages);
}

test("buildPaginationRange handles 1, 2, 5, 7, 12, and 60 total pages", () => {
  assert.deepEqual(buildPaginationRange(1, 1), [1]);
  assert.deepEqual(buildPaginationRange(1, 2), [1, 2]);
  assert.deepEqual(buildPaginationRange(3, 5), [1, 2, 3, 4, 5]);
  assert.deepEqual(buildPaginationRange(4, 7), [1, 2, 3, 4, 5, 6, 7]);

  assert.deepEqual(buildPaginationRange(1, 12), [1, 2, 3, "ellipsis", 12]);
  assert.deepEqual(buildPaginationRange(2, 12), [1, 2, 3, "ellipsis", 12]);
  assert.deepEqual(buildPaginationRange(3, 12), [1, 2, 3, 4, "ellipsis", 12]);
  assert.deepEqual(buildPaginationRange(6, 12), [
    1,
    "ellipsis",
    5,
    6,
    7,
    "ellipsis",
    12,
  ]);
  assert.deepEqual(buildPaginationRange(12, 12), [1, "ellipsis", 10, 11, 12]);

  for (const total of [1, 2, 5, 7, 12, 60]) {
    for (let p = 1; p <= total; p += 1) {
      const res = buildPaginationRange(p, total);
      assertValidRange(res, total);
    }
  }
});

test("buildPageHref omits page=1 and preserves existing filters", () => {
  const params = new URLSearchParams("category=mango&page=3&sort=newest");
  assert.equal(
    buildPageHref("/shop", params, 1),
    "/shop?category=mango&sort=newest",
  );
  assert.equal(
    buildPageHref("/shop", params, 4),
    "/shop?category=mango&page=4&sort=newest",
  );
  assert.equal(
    buildPageHref("/shop", new URLSearchParams("page=2"), 1),
    "/shop",
  );
});

test("clampPage clamps out-of-range and invalid pages", () => {
  assert.equal(clampPage(0, 5), 1);
  assert.equal(clampPage(-2, 5), 1);
  assert.equal(clampPage(Number.NaN, 5), 1);
  assert.equal(clampPage(99, 5), 5);
  assert.equal(clampPage(3, 5), 3);
  assert.equal(clampPage(4, 0), 1);
});
