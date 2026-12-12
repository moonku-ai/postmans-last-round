// The Postman's Last Round — every tuning number and colour in one place.
// A dawn city drawn on cream paper: ink-navy rooftops, vermilion postbox exit,
// mustard parcels, teal trams. The exit colour appears nowhere else, so the
// way out stays findable at a glance, even shrunk into a contact sheet.

export const VIEW = { width: 1280, height: 720 };
export const BOARD = { x: 28, y: 92, width: 812, height: 600 };
export const PANEL = { x: 864, y: 28, width: 388, height: 664 };

export const STEP_SECONDS = 1 / 60;
export const PLAYER_CELLS_PER_SECOND = 5.2;
export const TRAM_CELLS_PER_SECOND = 2.1;

export const COSTS = {
  wrongAddressSeconds: 5,   // a dead end stamped WRONG ADDRESS
  tramHitSeconds: 8,        // clipped by a tram on its avenue
  tollStamps: 2,            // a toll gate opens for two stamps
  whistleFreezeSeconds: 3,  // trams hold still after the whistle
  invulnerableSeconds: 1.6, // grace after a tram clip
};

export const SCORES = {
  stamp: 25,
  parcelDelivered: 400,
  districtCleared: 1000,
  secondLeft: 10,
  stepUnderPar: 4,
};

export const PALETTE = {
  paper: '#f4ead2',
  paperDeep: '#e9dcbc',
  paperPanel: '#fbf5e3',
  ink: '#22304a',
  inkSoft: '#46536e',
  roof: '#2e3d5c',
  roofLight: '#41557c',
  roofEdge: '#1b2740',
  streetPale: '#efe3c6',   // a street not yet inked onto the map
  streetInked: '#e2cf9f',  // a street the postman has walked
  streetLine: '#c9b47e',
  exit: '#d93a22',         // vermilion: exit postbox and nothing else
  exitGlow: '#ff7a4d',
  parcel: '#e8a812',
  parcelDark: '#b97d08',
  tram: '#177e7a',
  tramDark: '#0e5a57',
  stampBlue: '#31549e',
  oneWay: '#7a4fa3',
  toll: '#8a5a2b',
  good: '#2e7d4f',
  bad: '#c22f1d',
  muted: '#7c7460',
};

export const FONT_DISPLAY = 'Georgia, "Times New Roman", serif';
export const FONT_UI = '"Segoe UI", system-ui, -apple-system, sans-serif';
export const BEST_KEY = 'postmans-last-round.best';
