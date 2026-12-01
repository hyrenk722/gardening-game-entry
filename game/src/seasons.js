// seasons.js — the year on the roof: four seasons, weather, and the market.
// The season calendar is the game's clock: 12 days a season, 48 days a year.
// Planting in a crop's favourite season doubles its market price, so the real
// choice is always plant now, or wait for the season that pays.

export const SEASONS = [
  {
    id: 'spring', name: 'Spring', viet: 'Xuân', days: 12,
    sky: '#aee3f5', skyTop: '#7ec8ee', ground: '#8fce7d', soil: '#6b4a2f',
    accent: '#f7a8c4', text: '#274b2e',
    weather: ['sunny', 'sunny', 'rain', 'sunny', 'rain', 'sunny', 'sunny', 'rain', 'sunny', 'sunny', 'rain', 'sunny'],
  },
  {
    id: 'summer', name: 'Summer', viet: 'Hạ', days: 12,
    sky: '#ffe9a8', skyTop: '#ffd34d', ground: '#6db35a', soil: '#5d3d26',
    accent: '#ff9d2e', text: '#4a2f10',
    weather: ['sunny', 'sunny', 'sunny', 'drought', 'sunny', 'sunny', 'drought', 'sunny', 'rain', 'sunny', 'sunny', 'drought'],
  },
  {
    id: 'autumn', name: 'Autumn', viet: 'Thu', days: 12,
    sky: '#ffd9a0', skyTop: '#f5a55c', ground: '#c98a4b', soil: '#54341f',
    accent: '#e0651f', text: '#4a2410',
    weather: ['sunny', 'rain', 'sunny', 'sunny', 'rain', 'sunny', 'sunny', 'rain', 'sunny', 'sunny', 'rain', 'sunny'],
  },
  {
    id: 'winter', name: 'Winter', viet: 'Đông', days: 12,
    sky: '#dfe9f5', skyTop: '#a9c4e0', ground: '#b9c9d6', soil: '#4a3a2c',
    accent: '#7fb2e5', text: '#1f3550',
    weather: ['frost', 'sunny', 'frost', 'sunny', 'sunny', 'frost', 'sunny', 'sunny', 'frost', 'sunny', 'sunny', 'frost'],
  },
];

export const DAYS_PER_SEASON = 12;
export const TOTAL_DAYS = 48;
export const GOAL_COINS = 120;

// Which season a 1-based day number falls in, and the day inside that season.
export function seasonOf(day) {
  const idx = Math.min(3, Math.floor((day - 1) / DAYS_PER_SEASON));
  return { season: SEASONS[idx], index: idx, dayInSeason: day - idx * DAYS_PER_SEASON };
}

export function weatherOf(day) {
  const { season, dayInSeason } = seasonOf(day);
  return season.weather[dayInSeason - 1];
}

// Rain waters every planted bed for free; drought dries every bed one step;
// frost stalls growth for the day unless the bed was watered.
export function weatherLabel(w) {
  return { sunny: 'Sunny', rain: 'Rain — free watering!', drought: 'Drought — beds dry out', frost: 'Frost — growth stalls' }[w];
}
