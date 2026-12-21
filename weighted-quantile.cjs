"use strict";

const MAX = Number.MAX_SAFE_INTEGER;
function unsigned(x, name) {
  if (typeof x === "number" && Number.isSafeInteger(x) && x >= 0) return BigInt(x);
  if (typeof x === "bigint" && x >= 0n) return x;
  throw new TypeError(name + " must be a nonnegative exact integer");
}
/**
 * Exact descending weighted integral for an absolute rational weight quota.
 * Groups have nonnegative safe-integer score and weight arrays, with safe
 * local weight sum and an optional arbitrary-size nonnegative multiplier.
 */
function topWeighted(groups, quotaNumerator, quotaDenominator = 1n) {
  if (!Array.isArray(groups)) throw new TypeError("groups must be an array");
  const n = unsigned(quotaNumerator, "quota numerator");
  const d = unsigned(quotaDenominator, "quota denominator");
  if (!d) throw new RangeError("quota denominator must be positive");
  let totalWeight = 0n, largest = 0;

  for (const g of groups) {
    if (!g || !g.scores || !g.weights || g.scores.length !== g.weights.length ||
        !Number.isSafeInteger(g.scores.length) || g.scores.length < 0) throw new TypeError("invalid score/weight arrays");
    const factor = unsigned(g.multiplier ?? 1n, "group multiplier");
    let local = 0;
    for (let j = 0; j < g.scores.length; j++) {
      const s = g.scores[j], w = g.weights[j];
      if (!Number.isSafeInteger(s) || s < 0 || !Number.isSafeInteger(w) || w < 0) throw new TypeError("unsafe score or weight");
      if (w > MAX - local) throw new RangeError("split group to keep its local mass exact");
      local += w;
      if (w && factor && s > largest) largest = s;
    }
    totalWeight += BigInt(local) * factor;
  }
  if (n > d * totalWeight) throw new RangeError("quota larger than available mass");
  if (!n) return {threshold: null, integralNumerator: 0n, denominator: d, totalWeight, strictWeight: 0n, thresholdWeight: 0n};

  const within = new Float64Array(16), bins = Array(16).fill(0n);
  let lower = 0, left = n;
  const digits = Math.ceil(BigInt(largest).toString(2).length / 4);
  for (let place = digits - 1; place >= 0; place--) {
    const step = 2 ** (4 * place), upper = lower + 16 * step;
    bins.fill(0n);
    for (const g of groups) {
      const factor = unsigned(g.multiplier ?? 1n, "group multiplier");
      if (!factor) continue;
      within.fill(0);
      for (let j = 0; j < g.scores.length; j++) {
        const s = g.scores[j];
        if (s >= lower && s < upper) within[Math.floor((s-lower)/step)] += g.weights[j];
      }
      for (let k = 0; k < 16; k++) if (within[k]) bins[k] += factor * BigInt(within[k]);
    }
    let chosen = false;
    for (let k = 15; k >= 0; k--) {
      const mass = bins[k] * d;
      if (left > mass) left -= mass;
      else { lower += k * step; chosen = true; break; }
    }
    if (!chosen || !Number.isSafeInteger(lower)) throw new RangeError("inconsistent radix quota");
  }

  let strictWeight = 0n, thresholdWeight = 0n, excess = 0n;
  for (const g of groups) {
    const factor = unsigned(g.multiplier ?? 1n, "group multiplier");
    let hi = 0, eq = 0, bulk = 0n;
    for (let j = 0; j < g.scores.length; j++) {
      const s = g.scores[j], w = g.weights[j];
      if (s === lower) eq += w;
      else if (s > lower) { hi += w; bulk += BigInt(s-lower)*BigInt(w); }
    }
    strictWeight += BigInt(hi) * factor;
    thresholdWeight += BigInt(eq) * factor;
    excess += bulk * factor;
  }
  if (n <= strictWeight*d || n > (strictWeight+thresholdWeight)*d || left !== n - strictWeight*d)
    throw new RangeError("threshold mass check failed");
  return {threshold: lower, integralNumerator: BigInt(lower)*n+excess*d, denominator: d, totalWeight, strictWeight, thresholdWeight};
}
module.exports = {topWeighted};
