# Weighted Radix Integral

Integrate the highest scores up to an exact rational weight quota, including a partial contribution at the threshold. The implementation uses 16 radix bins instead of sorting or storing a histogram of all distinct scores. It has no dependencies.

```js
const { topWeighted } = require("./weighted-quantile.cjs");

const result = topWeighted(
  [{ scores: [8, 2], weights: [3, 4] }],
  7n, 2n,
);
console.log(result.threshold);           // 2
console.log(result.integralNumerator);   // 50n
console.log(result.denominator);         // 2n: integral = 25
```

Call `topWeighted(groups, quotaNumerator, quotaDenominator = 1n)` with a stable array of groups. Each group has aligned score and weight arrays of nonnegative JavaScript safe integers. The local weight sum must also be safe. An optional nonnegative `multiplier` applies to every weight in the group and may be a BigInt of any size. For a single entry with an arbitrary-size mass, use local weight 1 and set the multiplier to the mass. Quotas can be exact integers or BigInts; the denominator must be positive and the quota cannot exceed total mass.

The result returns `threshold`, `integralNumerator`, the unreduced input `denominator`, `totalWeight`, `strictWeight` (mass above the threshold), and `thresholdWeight` (all mass tied at the threshold). For a zero quota, the threshold is `null` and the integral and both threshold-related weights are zero.

For up to 53-bit scores, the selector uses at most 14 digit passes, then a final exact pass computes the weighted excess and validates the pivotal score. Safe-number storage is used only for exact local integer arithmetic. Combined masses and the integral are computed with BigInt. The auxiliary bin count is independent of the number of distinct scores; the method does not promise to outperform sorting for every input.

## Test

Run `node test.cjs` and `node test-boundaries.cjs`. Both use separate sorting-based references and cover fractional quotas, ties, large masses, typed arrays, and safe-integer boundaries.

MIT license.
