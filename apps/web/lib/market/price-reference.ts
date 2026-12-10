/**
 * Fair-value registry (EGP) for models where peer prices alone cannot be trusted.
 *
 * The overpricing engine derives a fair ceiling for every model automatically from the
 * catalog itself (75th percentile of same-condition peers, 85% of the median new price
 * when new offers exist). This registry is the last line of defence for legacy or
 * used-only parts where *all* sellers inflate the same model together, so peer data has
 * no honest anchor. Entries are fair maximums for used/open-box units in good condition;
 * new stock normally prices within roughly 10–30% of these values.
 *
 * It is plain data, open to extension for any category/model (GPUs, CPUs, RAM kits, ...).
 * Keep keys lowercase with single spaces; they must match the normalized catalog model.
 */
export const USED_PRICE_CEILINGS_EGP: Record<string, number> = {
  'gt 1030': 1400,
  'gt 710': 900,
  'gt 730': 1500,
  'gtx 750 ti': 3000,
  'gtx 950': 3500,
  'gtx 960': 4500,
  'gtx 1050': 4500,
  'gtx 1050 ti': 5000,
  'gtx 1060': 7000,
  'gtx 1070': 9000,
  'gtx 1080': 9500,
  'gtx 1660': 8000,
  'gtx 1660 super': 9000,
  'gtx 1660 ti': 9500,
  'rx 570': 3500,
  'rx 580': 4500,
  'rx 5500 xt': 8000,
  'rx 5600 xt': 11000,
  'rx 6800': 28000,
  'rx 6800 xt': 31000,
  'rtx 2060': 11000,
  'rtx 2070 super': 13500,
  'rtx 3050': 15000,
  'rtx 3060': 20000,
  'rtx 3060 ti': 19000,
  'rtx 3070': 21000,
  'rtx 3080': 29000,
  'rtx 3080 ti': 36000,
  'rtx 4060': 22000,
  'rtx 5050': 26000,
  'rtx 5060': 30000,
  'rtx 5060 ti': 44000,
  'rtx 5070': 47000,
  'rtx 5070 ti': 75000,
  'rtx 5080': 118000,
  'rtx 5090': 230000,
};

export function usedPriceCeiling(model: string): number | undefined {
  return USED_PRICE_CEILINGS_EGP[model.toLowerCase().replace(/\s+/g, ' ').trim()];
}
