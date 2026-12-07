// Starward Survey — tuning constants for the whole game.
// Every number the other modules argue about lives here, so the feel of the
// game can be changed in one place.

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 800;

// The star system is one big square of space; the camera follows the ship.
export const WORLD_SIZE = 6400;
export const STAR_POSITION = { x: WORLD_SIZE / 2, y: WORLD_SIZE / 2 };

// Ship handling: a light survey skiff with a thirsty main drive.
export const SHIP_RADIUS = 13;
export const THRUST_POWER = 265; // px per second^2 while the drive burns
export const TURN_RATE = 3.4; // radians per second
export const DRAG = 0.12; // gentle vacuum drag so drifting settles
export const MAX_SPEED = 430;

// Resources. Fuel is the clock of the game: every burn is a decision.
export const FUEL_MAX = 100;
export const FUEL_PER_SECOND = 4.6; // burned while thrusting
export const HULL_MAX = 100;
export const DATA_GOAL = 120; // survey data that completes the charter

// Scanning: hold position inside the ring, keep the channel open.
export const SCAN_RANGE = 150;
export const SCAN_SECONDS = 1.6;

// The star cooks anything that wanders too close.
export const STAR_HEAT_RADIUS = 340;
export const STAR_HEAT_DAMAGE = 9; // hull per second inside the heat radius

// Palette: deep space blues with amber instruments, teal discoveries.
export const COLORS = {
  spaceTop: '#040714',
  spaceBottom: '#0a1030',
  hudPanel: 'rgba(6, 14, 30, 0.78)',
  hudEdge: 'rgba(120, 190, 255, 0.35)',
  hudText: '#cfe6ff',
  hudDim: '#7d97b8',
  amber: '#ffb84d',
  teal: '#4de3c2',
  danger: '#ff6d5a',
  fuel: '#ffc857',
  hull: '#7dd069',
  data: '#4de3c2',
};
