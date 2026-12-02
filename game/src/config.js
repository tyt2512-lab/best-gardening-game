// Sunpatch — config.js
// Every tuning number for the garden: crops, seasons, weather, prices, goals.
// One job: hold the data. Nothing here runs the game.

export const SEASONS = [
  { id: 'spring', name: 'Spring', color: '#8fce6e', dark: '#4d8a3a', days: 7 },
  { id: 'summer', name: 'Summer', color: '#f2c94c', dark: '#b98a1d', days: 7 },
  { id: 'autumn', name: 'Autumn', color: '#e07b39', dark: '#a34d16', days: 7 },
  { id: 'winter', name: 'Winter', color: '#a8c8e8', dark: '#5b7fa6', days: 7 },
];

export const DAYS_PER_SEASON = 7;
export const TOTAL_DAYS = 28;
export const GOAL_COINS = 400;
export const START_COINS = 30;
export const CAN_CAPACITY = 6;

// Crops: daysToGrow counts watered days. favourite seasons grow one extra
// stage a day when watered. stageCount is the number of visible growth stages.
export const CROPS = {
  radish: {
    id: 'radish', name: 'Radish', emoji: '🥕', color: '#e2607a',
    seedPrice: 3, sellPrice: 8, growDays: 2,
    favourite: ['spring'], blurb: 'Fast and cheerful. Loves spring.',
  },
  lettuce: {
    id: 'lettuce', name: 'Lettuce', emoji: '🥬', color: '#7bc96f',
    seedPrice: 5, sellPrice: 12, growDays: 3,
    favourite: ['spring', 'summer'], blurb: 'Crisp leaves, steady earner.',
  },
  tomato: {
    id: 'tomato', name: 'Tomato', emoji: '🍅', color: '#e05252',
    seedPrice: 8, sellPrice: 20, growDays: 4,
    favourite: ['summer'], blurb: 'Slow in spring, glorious in summer.',
  },
  sunflower: {
    id: 'sunflower', name: 'Sunflower', emoji: '🌻', color: '#f2b705',
    seedPrice: 6, sellPrice: 15, growDays: 3,
    favourite: ['summer', 'autumn'], blurb: 'Turns to the sun anywhere.',
  },
  strawberry: {
    id: 'strawberry', name: 'Strawberry', emoji: '🍓', color: '#ef5b7a',
    seedPrice: 10, sellPrice: 26, growDays: 5,
    favourite: ['spring'], blurb: 'Sweet, pricey, worth the wait.',
  },
  pumpkin: {
    id: 'pumpkin', name: 'Pumpkin', emoji: '🎃', color: '#ef8f2e',
    seedPrice: 12, sellPrice: 35, growDays: 6,
    favourite: ['autumn'], blurb: 'The autumn jackpot. Needs patience.',
  },
};

export const CROP_ORDER = ['radish', 'lettuce', 'tomato', 'sunflower', 'strawberry', 'pumpkin'];

// Weather: rolled each morning. Rain waters every bed for free.
export const WEATHER = {
  sunny: { id: 'sunny', name: 'Sunny', emoji: '☀️', chance: 0.55 },
  cloudy: { id: 'cloudy', name: 'Cloudy', emoji: '⛅', chance: 0.2 },
  rain: { id: 'rain', name: 'Rain', emoji: '🌧️', chance: 0.25 },
};

export const PLOTS_COLS = 4;
export const PLOTS_ROWS = 3;
export const WEED_CHANCE_PER_DAY = 0.14;
export const WELL_X = 0; // the well sits at the left edge of the garden

// Growth stages shown on a crop: 0 seed, 1 sprout, 2 growing, 3 almost, 4 ripe.
export const STAGE_NAMES = ['Seed', 'Sprout', 'Growing', 'Almost ripe', 'Ripe!'];
