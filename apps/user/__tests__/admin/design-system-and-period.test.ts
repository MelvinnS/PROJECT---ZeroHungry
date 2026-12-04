import test from "node:test";
import assert from "node:assert/strict";
import { computeStatsForPeriod, PERIOD_CONFIGS } from "../../lib/admin/period-metrics";
import { INITIAL_STAT_CARDS } from "../../lib/admin/dashboard-data";
import {
  formatDecimalID,
  formatNumberID,
  formatPercentID,
  formatRupiah,
} from "../../lib/admin/format";
import { SEMANTIC_BADGE_STYLES } from "../../components/admin/ui/AdminSystem";

test("Filter periode global mengubah nilai dan label pembanding semua kartu Dasbor", () => {
  const s7 = computeStatsForPeriod(INITIAL_STAT_CARDS, "7d");
  const s30 = computeStatsForPeriod(INITIAL_STAT_CARDS, "30d");
  const sq = computeStatsForPeriod(INITIAL_STAT_CARDS, "quarter");

  assert.equal(s7.config.compareLabel, "vs 7 hari lalu");
  assert.equal(s30.config.compareLabel, "vs 30 hari lalu");
  assert.equal(sq.config.compareLabel, "vs kuartal lalu");

  const recipes7 = s7.stats[2].value;
  const recipes30 = s30.stats[2].value;
  const recipesQ = sq.stats[2].value;
  assert.ok(recipes7 < recipes30 && recipes30 < recipesQ);
  assert.ok(PERIOD_CONFIGS["30d"].trends["total-users"].includes(","));
});

test("Utilitas format tunggal id-ID dan peta warna semantik sistem desain", () => {
  assert.equal(formatNumberID(12480), "12.480");
  assert.equal(formatDecimalID(2.84, 2), "2,84");
  assert.equal(formatPercentID(14.2), "+14,2%");
  assert.ok(formatRupiah(150000).includes("150.000"));
  assert.equal(Object.keys(SEMANTIC_BADGE_STYLES).length, 5);
});
