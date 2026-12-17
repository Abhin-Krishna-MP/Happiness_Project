/** Persist rupee amounts as whole paise so MongoDB sums and comparisons stay exact. */
export const toPaise = (rupees: number): bigint => BigInt(Math.round(rupees * 100));
export const fromPaise = (paise: bigint): number => Number(paise) / 100;
