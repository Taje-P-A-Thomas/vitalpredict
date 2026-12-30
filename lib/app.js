export const APP = {
  id: 'vitalpredict',
  name: 'VitalPredict',
  icon: '🫀',
  tagline: 'Wellness digital twin & venture model',
  headline: 'A digital twin for everyday wellness data, with the business model to back it.',
  lede:
    'Build fictional "twins" from daily wellness readings, see trends and a 30-day forecast, ' +
    'test what-if habit changes, then map the venture on a Business Model Canvas and ' +
    'stress-test its unit economics.',
  features: [
    'Twins with daily readings: resting heart rate, HRV, sleep, steps, weight, stress',
    'Trend lines, a readiness score and a 30-day forecast band',
    'What-if levers for sleep and activity',
    'Editable Business Model Canvas, saved as you type',
    'Unit economics: LTV, CAC payback, 36-month subscriber and cash projection',
  ],
  brand: '#be185d',
  brand2: '#9d174d',
  soft: '#fdf2f8',
  disclaimer:
    'Concept app for wellness modelling only. Not medical advice, not a medical device, and no diagnosis. Sample people and numbers are fictional.',
  nav: [
    { href: '/', label: 'Twins', match: ['/twins'] },
    { href: '/canvas', label: 'Business canvas' },
    { href: '/economics', label: 'Unit economics' },
  ],
};
