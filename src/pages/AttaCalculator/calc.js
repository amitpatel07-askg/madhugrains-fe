// The sums behind the "how much atta a month" calculator (/atta-calculator). Plain functions, no React.
//
// Atta per roti (dry flour, dusting flour included): a medium roti is made from a dough ball of about 40-45 g, and
// dough is roughly 6 parts flour to 4 parts water, so it holds about 26 g of flour; with the flour used for rolling
// that is about 30 g. Small phulkas about 20 g, big rotis about 40 g. So 1 kg of atta makes about 33 medium rotis.
// These are kitchen estimates, shown on the page as such; nothing here says how much anyone should eat.
export const ROTI_GRAMS = { small: 20, medium: 30, large: 40 };
export const DAYS = 30;
export const EXTRA = 0.1; // the "parathas, puris and guests" allowance, when ticked

export const LIMITS = { adults: [0, 15], adultRotis: [1, 15], kids: [0, 10], kidRotis: [1, 10] };
export const DEFAULTS = { adults: 2, adultRotis: 6, kids: 2, kidRotis: 3, size: 'medium', extra: true };

const clampInt = (v, [lo, hi], d) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d;
};

// Any stored or shared values, made safe.
export function cleanInput(v = {}) {
  return {
    adults: clampInt(v.adults, LIMITS.adults, DEFAULTS.adults),
    adultRotis: clampInt(v.adultRotis, LIMITS.adultRotis, DEFAULTS.adultRotis),
    kids: clampInt(v.kids, LIMITS.kids, DEFAULTS.kids),
    kidRotis: clampInt(v.kidRotis, LIMITS.kidRotis, DEFAULTS.kidRotis),
    size: ROTI_GRAMS[v.size] ? v.size : DEFAULTS.size,
    extra: typeof v.extra === 'boolean' ? v.extra : DEFAULTS.extra,
  };
}

export function monthlyNeed(v) {
  const rotisPerDay = v.adults * v.adultRotis + v.kids * v.kidRotis;
  const gramsPerDay = rotisPerDay * ROTI_GRAMS[v.size] * (v.extra ? 1 + EXTRA : 1);
  const kgPerMonth = (gramsPerDay * DAYS) / 1000;
  return { rotisPerDay, rotisPerMonth: rotisPerDay * DAYS, gramsPerDay, kgPerMonth };
}

// Which packs to buy for one month. packs: [{ pack: '10 Kg Pack', kg: 10 }, …].
// Few packs, little left over, never much more than about a month's worth, and a shortfall of up to 3 % is accepted
// because the need itself is an estimate. Returns up to two plans, best first, each as
// { items: [{ pack, kg, qty }], kg, packs }. The second is a real choice, not "the same plus a 1 kg pack": if the best
// plan uses the 25 kg bag, the other uses only packs, and the other way round; failing that, the next best plan that
// is not the best one with something added. A plan much worse than the best is never offered.
export function packPlans(need, packs) {
  if (!(need > 0)) return [];
  const sizes = [...packs].sort((a, b) => b.kg - a.kg);
  const maxTotal = need * 1.35 + 1;
  // Small packs are capped (five 1 kg packs are a 5 kg pack), which also keeps the search small for big families.
  const caps = sizes.map((s, i) =>
    i === 0 ? Math.ceil(maxTotal / s.kg) : Math.min(Math.ceil(maxTotal / s.kg), Math.max(3, Math.round(sizes[i - 1].kg / s.kg) - 1)));
  const plans = [];
  const walk = (i, chosen, total, n) => {
    if (total > maxTotal) return;
    if (i === sizes.length) {
      if (n === 0 || total < need * 0.97) return;
      const excess = Math.max(0, total - need);
      const short = Math.max(0, need - total);
      plans.push({ score: n + 0.3 * excess + 1.2 * short, kg: total, packs: n, items: chosen.filter((x) => x.qty > 0) });
      return;
    }
    for (let q = 0; q <= caps[i]; q += 1) walk(i + 1, [...chosen, { ...sizes[i], qty: q }], total + q * sizes[i].kg, n + q);
  };
  walk(0, [], 0, 0);
  if (!plans.length) return [];
  plans.sort((a, b) => a.score - b.score || a.packs - b.packs);
  const [best] = plans;
  const usesBulk = (p) => p.items.some((x) => x.kg === sizes[0].kg);
  const qtyOf = (p, kg) => p.items.find((x) => x.kg === kg)?.qty || 0;
  const addsTo = (p, base) => base.items.every((x) => qtyOf(p, x.kg) >= x.qty);
  const fair = plans.filter((p) => p !== best && p.score <= best.score + 2.5 && !(p.kg === best.kg && p.packs === best.packs));
  const other = fair.find((p) => usesBulk(p) !== usesBulk(best)) || fair.find((p) => !addsTo(p, best));
  return other ? [best, other] : [best];
}

// "22.4" -> 22.5: the need is shown to the nearest half kilo.
export const roundHalf = (kg) => Math.round(kg * 2) / 2;
