// Run with: npm test
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { demoStudent } from "./demo-fixtures.ts";
import { balanceSeries, chartPaths, donutSegments } from "./finance-visuals.ts";

const { month, spending } = demoStudent;

describe("demo month", () => {
  it("spending categories add up to the month's spent total", () => {
    assert.equal(spending.reduce((t, s) => t + s.amount, 0), month.spent);
  });
});

describe("balanceSeries", () => {
  const series = balanceSeries(month.income, spending);

  it("starts at income and ends exactly at income minus spending", () => {
    assert.equal(series.length, 31);
    assert.equal(series[0], 900);
    assert.equal(series.at(-1), 80);
  });

  it("pays rent on day 1 and never goes up afterwards", () => {
    assert.ok(series[1] <= 900 - 380);
    for (let i = 2; i < series.length; i++) assert.ok(series[i] <= series[i - 1]);
  });
});

describe("chartPaths", () => {
  it("spans the full width and closes the area", () => {
    const { line, area, lastX } = chartPaths([3, 2, 1], 100, 40);
    assert.match(line, /^M0\.0,/);
    assert.equal(lastX, 100);
    assert.match(area, /Z$/);
  });
});

describe("donutSegments", () => {
  it("lays segments end to end around the circle", () => {
    const segs = donutSegments([1, 1], 100, 0);
    assert.deepEqual(segs.map((s) => s.offset), [-0, -50]);
    assert.equal(segs[0].dash, "50 50");
  });
});
