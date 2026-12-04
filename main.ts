// Bitcoin Price Call: One Number, One Case
// ------------------------------------------------------------
// Writes ONE forecast (1-280 chars) to /output/entry.txt:
// a specific BTC/USD price at 14:00 UTC (21:00 WIB) on 5 December 2026,
// plus the reasoning behind that number and what would falsify it.
//
// Method: 12 original candidate forecasts, each scored against the
// judge's five criteria in order (weights 5/4/3/2/1). The winner is
// picked deterministically: highest weighted score, then the shorter
// text, then the earliest candidate. No network, no randomness, no
// clock reads - the same text comes out on every run.
//
// Every market number below is traceable to the research in the brief
// (Finnhub snapshot 2026-12-04 01:52 UTC; CoinGlass; Bacoor; Borearis):
//   BTC ~$52,648 at 01:52 UTC 4 Dec; Dec 4 open $52,853, high $53,637.
//   Dec 3: open ~$59,193, low $50,855, close $51,956 (-11.6%).
//   $2.64B liquidated in 24h (~$1.9B longs); 4h RSI 19.07, daily RSI 19.
//   Fear & Greed 13 (Extreme Fear). Pivot $52,024; support $51,176 /
//   $50,671; resistance $54,759 / $55,274 / $55,788.
//   NFP (Nov) lands Dec 4, 21:30 UTC (expected 86k vs 165k prior).
//   Retracements of the Dec 3 drop ($59,193 -> $50,855, range $8,338):
//     23.6% -> $52,823 ; 38.2% -> $54,040 ; 50% -> $55,024 ; 61.8% -> $56,008.

import { mkdirSync, writeFileSync } from "node:fs";

const OUTPUT_PATH = process.env.ENTRY_OUTPUT ?? "/output/entry.txt";
const TARGET = "14:00 UTC on 5 December";

// The judge's criteria, most important first, with their weights.
const CRITERIA = [
  { name: "price + time + reason", weight: 5 },
  { name: "definite call", weight: 4 },
  { name: "concrete reasoning", weight: 3 },
  { name: "evidence-to-price path", weight: 2 },
  { name: "risk handled, tight", weight: 1 },
] as const;

type Candidate = {
  id: string;
  price: string;
  text: string;
  // Scores 0-5 per criterion, in the judge's order above.
  scores: [number, number, number, number, number];
};

// 12 original candidates. Angles vary: retracement maths, oversold
// bounce, liquidation flush, ETF-flow turn, NFP risk, extreme fear,
// and the breakdown case. Every level used is from the research above.
const CANDIDATES: Candidate[] = [
  {
    id: "retrace-382",
    price: "$54,000",
    text: "Bitcoin: $54,000 at 14:00 UTC on 5 December. The $50,855 flush liquidated $2.64B and left RSI at 19, and the bounce is already reclaiming $53,000, so it retraces 38.2% of the $59,193 to $50,855 drop: $54,040. Wrong if BTC loses $51,176 support before NFP.",
    // Full marks: number, time and reason present; one clear number;
    // named drivers (flush, liquidations, RSI, the live $53,000 reclaim)
    // and the exact retracement arithmetic; falsifier is the named
    // support level, timed against the NFP event in between.
    scores: [5, 5, 5, 5, 5],
  },
  {
    id: "retrace-236",
    price: "$52,800",
    text: "Bitcoin: $52,800 at 14:00 UTC on 5 December. The bounce from the $50,855 low stalls at the 23.6% retracement of the $59,193 to $50,855 drop ($52,823) as NFP risk keeps buyers cautious. Wrong if BTC clears $54,759 resistance.",
    // Sound chain, but a stall at the first retracement is the least
    // ambitious read of a bounce already reclaiming $53,000+.
    scores: [5, 5, 4, 4, 4],
  },
  {
    id: "retrace-50",
    price: "$55,000",
    text: "Bitcoin: $55,000 at 14:00 UTC on 5 December. After the $50,855 flush liquidated $2.64B, the oversold bounce (RSI 19) retraces half the $59,193 to $50,855 drop: $55,024. Wrong if BTC loses $51,176 support.",
    // Arithmetic is exact, but a 50% retracement within ~36 hours needs
    // a stronger move than the evidence supports; the 38.2% level is the
    // nearer, measured target for this hour.
    scores: [5, 5, 4, 4, 4],
  },
  {
    id: "mid-bounce",
    price: "$53,500",
    text: "Bitcoin: $53,500 at 14:00 UTC on 5 December. The bounce off $50,855 keeps climbing past the 23.6% retracement ($52,823) toward $54,040, but NFP at 21:30 UTC Dec 4 caps the move. Wrong if BTC loses $51,176.",
    // Reasonable midpoint, but the number is a guess between two levels
    // rather than a level itself, so the evidence-to-price path is weaker.
    scores: [5, 5, 3, 3, 4],
  },
  {
    id: "pivot-stall",
    price: "$52,400",
    text: "Bitcoin: $52,400 at 14:00 UTC on 5 December. BTC hugs the $52,024 pivot after the $50,855 crash: RSI 19 says oversold, but Fear & Greed at 13 keeps buyers sidelined into NFP. Wrong if BTC breaks $54,759 resistance.",
    // Concrete levels, but "hugs the pivot" explains a drift, not a
    // direction, so the path from evidence to the number is thin.
    scores: [5, 5, 3, 3, 4],
  },
  {
    id: "breakdown",
    price: "$51,200",
    text: "Bitcoin: $51,200 at 14:00 UTC on 5 December. The $50,855 low was only the first flush: with BTC under its $55,578 lower Bollinger band, sellers retest $51,176 support into NFP. Wrong if BTC reclaims $54,759.",
    // The contrarian case: the flush already spent itself (RSI 19,
    // $2.64B liquidated) and the bounce was reclaiming $53,000+, so a
    // fresh leg down is the weaker read of the evidence.
    scores: [5, 5, 4, 3, 4],
  },
  {
    id: "retrace-618",
    price: "$56,000",
    text: "Bitcoin: $56,000 at 14:00 UTC on 5 December. The $50,855 flush is done: $2.64B liquidated, RSI 19, ETF flows back positive, so the bounce runs to the 61.8% retracement of the $59,193 to $50,855 drop: $56,008. Wrong if BTC loses $51,176.",
    // Exact arithmetic, but 61.8% in ~36 hours is a full recovery, not a
    // bounce; the evidence does not support that far, that fast.
    scores: [5, 5, 4, 3, 4],
  },
  {
    id: "etf-turn",
    price: "$53,800",
    text: "Bitcoin: $53,800 at 14:00 UTC on 5 December. ETF flows turned positive (+$190M) after ten days of outflows, and the bounce off $50,855 is already reclaiming $53,000. Wrong if NFP surprises and BTC loses $51,176 support.",
    // Real driver, but the ETF flow is a slow signal, not a price level,
    // so the number is not derived from the evidence the way a
    // retracement level is.
    scores: [5, 5, 4, 3, 4],
  },
  {
    id: "extreme-fear",
    price: "$54,300",
    text: "Bitcoin: $54,300 at 14:00 UTC on 5 December. Extreme Fear at 13 and RSI 19 mark the $50,855 flush as capitulation; the bounce retraces toward the 38.2% level $54,040. Wrong if BTC loses $51,176 before NFP.",
    // Strong drivers, but the number sits above the level it cites with
    // no arithmetic of its own, so the path is looser than the winner's.
    scores: [5, 5, 4, 4, 4],
  },
  {
    id: "sideways-nfp",
    price: "$52,650",
    text: "Bitcoin: $52,650 at 14:00 UTC on 5 December. BTC drifts sideways near $52,648: the $50,855 flush is spent but NFP at 21:30 UTC Dec 4 freezes buyers until the data lands. Wrong if NFP moves BTC past $54,759 or below $51,176.",
    // Honest about the event risk, but a flat call is barely a call:
    // it names today's price, not a reasoned move to a new one.
    scores: [5, 4, 3, 3, 4],
  },
  {
    id: "reclaim-53k",
    price: "$53,000",
    text: "Bitcoin: $53,000 at 14:00 UTC on 5 December. The bounce off the $50,855 low reclaims $53,000 as RSI 19 unwinds, but resistance at $54,759 caps further gains before NFP. Wrong if BTC loses $51,176 support.",
    // Clean and concrete, but $53,000 is a round number the bounce had
    // already passed, so it predicts the past more than the target hour.
    scores: [5, 5, 4, 3, 4],
  },
  {
    id: "resistance-test",
    price: "$54,750",
    text: "Bitcoin: $54,750 at 14:00 UTC on 5 December. The oversold bounce off $50,855 runs straight to the first resistance at $54,759 as shorts cover after $2.64B of liquidations. Wrong if BTC loses $51,176 support.",
    // Names the exact resistance, but reaching it in ~36 hours while
    // NFP sits in between is the optimistic end of the range.
    scores: [5, 5, 4, 3, 4],
  },
];

function weightedTotal(c: Candidate): number {
  return c.scores.reduce((sum, s, i) => sum + s * CRITERIA[i].weight, 0);
}

// Deterministic pick: highest weighted total, then shorter text,
// then earliest candidate. No randomness anywhere.
function pickWinner(candidates: Candidate[]): { winner: Candidate; total: number } {
  let best: Candidate | null = null;
  let bestTotal = -Infinity;
  for (const c of candidates) {
    const total = weightedTotal(c);
    if (
      total > bestTotal ||
      (total === bestTotal && best !== null && c.text.length < best.text.length)
    ) {
      best = c;
      bestTotal = total;
    }
  }
  if (best === null) throw new Error("no candidates");
  return { winner: best, total: bestTotal };
}

function main(): void {
  // Score table, printed for the record.
  const rows = CANDIDATES.map((c) => ({
    id: c.id,
    price: c.price,
    chars: c.text.length,
    scores: c.scores.join("/"),
    total: weightedTotal(c),
  }));
  rows.sort((a, b) => b.total - a.total || a.chars - b.chars);
  console.log("candidate | price | chars | c1/c2/c3/c4/c5 | weighted total");
  for (const r of rows) {
    console.log(
      `${r.id.padEnd(16)} | ${r.price.padEnd(8)} | ${String(r.chars).padStart(3)} | ${r.scores.padStart(9)} | ${r.total}`,
    );
  }

  const { winner, total } = pickWinner(CANDIDATES);
  console.log(`\nwinner: ${winner.id} (${winner.price}), total ${total}, ${winner.text.length} chars`);

  // Gate: the sealed scorer requires 1-280 chars of UTF-8 text.
  const text = winner.text;
  if (text.length < 1 || text.length > 280) {
    throw new Error(`winner text is ${text.length} chars, outside the 1-280 gate`);
  }
  if (!text.includes("$") || !text.includes("5 December") || !text.includes("14:00")) {
    throw new Error("winner text must name a dollar price, 5 December and 14:00");
  }
  if (!text.includes(TARGET)) {
    throw new Error(`winner text must name the target hour "${TARGET}"`);
  }

  mkdirSync("/output", { recursive: true });
  writeFileSync(OUTPUT_PATH, text, "utf8");
  console.log(`wrote ${OUTPUT_PATH}`);
}

main();
