// Equivalent full-year production for a non-leap year, without a ramp-up profile.
export function annualTwh(mw: number, capacityFactorPercent: number) {
  return mw * 8760 * capacityFactorPercent / 100 / 1_000_000;
}

export function generationShare(twh: number, nationalTwh: number) {
  return twh / nationalTwh * 100;
}
