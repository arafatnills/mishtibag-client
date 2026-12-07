import assert from "node:assert/strict";
import { calculateCartLineOffer, toBanglaDigits } from "../lib/format";
import {
  calculateOfferProgress,
  getOfferUnitLabel,
} from "../lib/offerProgress";
import type { Offer } from "../types";

// Mirrors server `calculateLineOffer` rule in mishtibag-Server/src/app/utils/helpers.ts
function serverOfferFormula(buyQty: number, freeQty: number, paidQty: number) {
  if (buyQty <= 0 || paidQty < buyQty) return 0;
  return Math.floor(paidQty / buyQty) * freeQty;
}

const NOW = Date.now();

const baseOffer: Offer = {
  id: "offer-gur",
  productId: "prod-1",
  variantId: null,
  title: "৫ কেজি কিনলে ১ কেজি ফ্রি",
  titleEn: "Buy 5 kg get 1 kg FREE",
  description: null,
  buyQuantity: 5,
  freeQuantity: 1,
  startsAt: null,
  endsAt: null,
  isActive: true,
};

// 1. Buy 5 get 1 free across 0, 1, 4, 5, 6, 9, 10, 11 paid units + server parity
const expectedCases = [
  { qty: 0, free: 0, remaining: 5, justEarned: false },
  { qty: 1, free: 0, remaining: 4, justEarned: false },
  { qty: 4, free: 0, remaining: 1, justEarned: false },
  { qty: 5, free: 1, remaining: 5, justEarned: true },
  { qty: 6, free: 1, remaining: 4, justEarned: true },
  { qty: 9, free: 1, remaining: 1, justEarned: true },
  { qty: 10, free: 2, remaining: 5, justEarned: true },
  { qty: 11, free: 2, remaining: 4, justEarned: true },
];

for (const tc of expectedCases) {
  const res = calculateOfferProgress({
    offers: [baseOffer],
    paidQuantity: tc.qty,
    nowMs: NOW,
  });
  assert.ok(res, `Expected progress result for qty=${tc.qty}`);
  assert.equal(res.freeEarned, tc.free, `freeEarned for qty=${tc.qty}`);
  assert.equal(
    res.remainingToNext,
    tc.remaining,
    `remainingToNext for qty=${tc.qty}`,
  );
  assert.equal(res.justEarned, tc.justEarned, `justEarned for qty=${tc.qty}`);

  // Cross-check client calculator & server formula
  const clientCalc = calculateCartLineOffer([baseOffer], null, tc.qty);
  const serverFree = serverOfferFormula(
    baseOffer.buyQuantity,
    baseOffer.freeQuantity,
    tc.qty,
  );
  assert.equal(
    res.freeEarned,
    clientCalc.freeQuantity,
    `clientCalc parity for qty=${tc.qty}`,
  );
  assert.equal(
    res.freeEarned,
    serverFree,
    `serverCalc parity for qty=${tc.qty}`,
  );
}

// 2. Fractional quantities (never zero or negative remaining)
for (const qty of [0.5, 1.5, 2.25, 4.5, 5]) {
  const frac = calculateOfferProgress({
    offers: [baseOffer],
    paidQuantity: qty,
    nowMs: NOW,
  });
  assert.ok(frac);
  assert.ok(frac.remainingToNext > 0, `remainingToNext > 0 for qty=${qty}`);
}
const fracAt45 = calculateOfferProgress({
  offers: [baseOffer],
  paidQuantity: 4.5,
  nowMs: NOW,
});
assert.equal(fracAt45?.remainingToNext, 0.5);

// 3. Inactive / future / expired offers return null
assert.equal(
  calculateOfferProgress({
    offers: [{ ...baseOffer, isActive: false }],
    paidQuantity: 3,
    nowMs: NOW,
  }),
  null,
);
assert.equal(
  calculateOfferProgress({
    offers: [{ ...baseOffer, startsAt: new Date(NOW + 60_000).toISOString() }],
    paidQuantity: 3,
    nowMs: NOW,
  }),
  null,
);
assert.equal(
  calculateOfferProgress({
    offers: [{ ...baseOffer, endsAt: new Date(NOW - 60_000).toISOString() }],
    paidQuantity: 3,
    nowMs: NOW,
  }),
  null,
);

// 4. Stock limits (paid + free must fit in stock)
const tightStock = calculateOfferProgress({
  offers: [baseOffer],
  paidQuantity: 4,
  stock: 5, // needs 5 paid + 1 free = 6
  nowMs: NOW,
});
assert.equal(tightStock?.canAddMore, false);
assert.equal(tightStock?.insufficientStock, true);

const enoughStock = calculateOfferProgress({
  offers: [baseOffer],
  paidQuantity: 4,
  stock: 6,
  nowMs: NOW,
});
assert.equal(enoughStock?.canAddMore, true);

const zeroStock = calculateOfferProgress({
  offers: [baseOffer],
  paidQuantity: 1,
  stock: 0,
  nowMs: NOW,
});
assert.equal(zeroStock?.canAddMore, false);

// 5. Variant-specific offer wins over product-wide offer
const variantOffer: Offer = {
  ...baseOffer,
  id: "offer-var-1",
  variantId: "var-1",
  buyQuantity: 3,
  freeQuantity: 1,
};
const varProgress = calculateOfferProgress({
  offers: [baseOffer, variantOffer],
  variantId: "var-1",
  paidQuantity: 2,
  nowMs: NOW,
});
assert.equal(varProgress?.offer.id, "offer-var-1");
assert.equal(varProgress?.remainingToNext, 1);

// 6. Bangla & English labels and numerals
assert.equal(getOfferUnitLabel("KG", null, "bn"), "কেজি");
assert.equal(getOfferUnitLabel("KG", null, "en"), "kg");
assert.equal(getOfferUnitLabel("KG", "১ কেজি জার", "bn"), "টি");
assert.equal(getOfferUnitLabel("KG", "1kg Jar", "en"), "pcs");
assert.equal(toBanglaDigits(5), "৫");

console.log(
  "PASS: Offer progress unit tests & server parity checks (all edge cases passed)",
);
