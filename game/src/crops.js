// crops.js — every crop the rooftop garden can grow: its schedule, price and look.
// A crop pays on its own schedule; the season it loves pays double at market.

export const CROPS = [
  {
    id: 'radish', name: 'Radish', viet: 'Củ cải', key: '1',
    days: 2, water: 1, seedCost: 1, basePrice: 3,
    bestSeason: 'spring', color: '#e5484d', leaf: '#3f9e4d',
    blurb: 'Fast and cheap. Ready in 2 days.',
  },
  {
    id: 'lettuce', name: 'Lettuce', viet: 'Xà lách', key: '2',
    days: 3, water: 1, seedCost: 2, basePrice: 5,
    bestSeason: 'spring', color: '#7dc383', leaf: '#4c9a52',
    blurb: 'Leafy spring favourite.',
  },
  {
    id: 'carrot', name: 'Carrot', viet: 'Cà rốt', key: '3',
    days: 4, water: 1, seedCost: 2, basePrice: 7,
    bestSeason: 'summer', color: '#f08a1d', leaf: '#3f9e4d',
    blurb: 'Sweet roots, loves the sun.',
  },
  {
    id: 'tomato', name: 'Tomato', viet: 'Cà chua', key: '4',
    days: 5, water: 2, seedCost: 3, basePrice: 10,
    bestSeason: 'summer', color: '#d92626', leaf: '#2f7d38',
    blurb: 'Thirsty, but summer pays double.',
  },
  {
    id: 'pumpkin', name: 'Pumpkin', viet: 'Bí đỏ', key: '5',
    days: 6, water: 2, seedCost: 4, basePrice: 14,
    bestSeason: 'autumn', color: '#f47b20', leaf: '#2f7d38',
    blurb: 'Big autumn prize, slow to grow.',
  },
  {
    id: 'strawberry', name: 'Strawberry', viet: 'Dâu tây', key: '6',
    days: 4, water: 1, seedCost: 3, basePrice: 9,
    bestSeason: 'autumn', color: '#e0224e', leaf: '#3f9e4d',
    blurb: 'Autumn berries, worth the wait.',
  },
];

export function cropById(id) {
  return CROPS.find((c) => c.id === id) || null;
}

// Growth stage of a planted crop: 0 sprout, 1 young, 2 grown, 3 ready.
export function growthStage(crop, ageDays) {
  if (ageDays <= 0) return 0;
  const frac = ageDays / crop.days;
  if (frac < 0.35) return 0;
  if (frac < 0.7) return 1;
  if (frac < 1) return 2;
  return 3;
}

export function isReady(crop, ageDays) {
  return ageDays >= crop.days;
}

// Market price of one harvested crop in a given season.
export function sellPrice(crop, seasonId) {
  return crop.basePrice * (seasonId === crop.bestSeason ? 2 : 1);
}
