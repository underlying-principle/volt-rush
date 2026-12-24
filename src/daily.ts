// Rotating UTC-daily bonus missions. This pool and picker are mirrored verbatim
// inside public/engine.html and asserted identical in tests/daily.test.mjs.
export type MissionMetric = 'perfect' | 'near' | 'drift' | 'land' | 'win' | 'clear' | 'td';
export interface MissionDef { metric: MissionMetric; target: number; label: string; }

export const MISSION_POOL: MissionDef[] = [
  { metric: 'perfect', target: 4, label: 'Trigger 4 Perfect Nitros' },
  { metric: 'near', target: 12, label: 'Score 12 near misses' },
  { metric: 'drift', target: 25, label: 'Drift for 25 seconds total' },
  { metric: 'land', target: 8, label: 'Land 8 stunt jumps' },
  { metric: 'win', target: 2, label: 'Win 2 races in 1st place' },
  { metric: 'clear', target: 3, label: 'Pass 3 circuit missions' },
  { metric: 'td', target: 8, label: 'Knock down 8 traffic cars' },
  { metric: 'perfect', target: 7, label: 'Trigger 7 Perfect Nitros' },
  { metric: 'near', target: 20, label: 'Score 20 near misses' },
  { metric: 'drift', target: 40, label: 'Drift for 40 seconds total' },
];

export const DAILY_MISSION_REWARD = 1200;
export const BONUS_STAR_REWARD = 750;
export const BONUS_SET_REWARD = 1500;

export function dailyMissionDefs(day: number): MissionDef[] {
  let seed = (Math.imul(day ^ 0x9e3779b9, 2654435761) >>> 0);
  const next = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const pool = MISSION_POOL.slice();
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    const t = pool[i]; pool[i] = pool[j]; pool[j] = t;
  }
  return pool.slice(0, 3);
}

export const BONUS_STAR_1_LABEL = 'Earn a Silver medal or better';
export const TRACK_BONUS_LABELS: [string, string][] = [
  ['Trigger 2 Perfect Nitros', 'Score 5 near misses'],
  ['Reach 300 km/h top speed', 'Score 6 near misses'],
  ['Drift for 8 seconds in one run', 'Land 2 stunt jumps cleanly'],
  ['Complete 8 overtakes in one run', 'Finish a race in 1st place'],
  ['Score 8 near misses', 'Reach 280 km/h top speed'],
  ['Drift for 10 seconds in one run', 'Trigger 2 Perfect Nitros'],
  ['Land 3 stunt jumps in one run', 'Drift for 8 seconds in one run'],
  ['Reach 310 km/h top speed', 'Complete 10 overtakes in one run'],
  ['Score 8 near misses in one run', 'Drift for 12 seconds in one run'],
  ['Land 4 stunt jumps in one run', 'Trigger 2 Perfect Nitros'],
  ['Reach 320 km/h top speed', 'Complete 10 overtakes in one run'],
  ['Finish a race in 1st place', 'Trigger 3 Perfect Nitros'],
  ['Reach 340 km/h top speed', 'Drift for 10 seconds in one run'],
  ['Trigger 3 Perfect Nitros', 'Complete 8 overtakes in one run'],
];
