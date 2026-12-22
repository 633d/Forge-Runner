export interface SeasonTheme {
  id: string;
  name: string;
  levels: [number, number];
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  bossSkyTop: string;
  bossSkyMid: string;
  bossSkyBottom: string;
  moonFill: string;
  moonCrater: string;
  moonGlow: string;
  fogColor: string;
  farHillFill: string;
  midHillFill: string;
  groundFill: string;
  roadFill: string;
  roadPebble: string;
  propDark: string;
  propMid: string;
  eyeColor: string;
  outline: string;
}

/**
 * Per-season visual themes. Add Season 2 here later without changing rendering code.
 */
export const SEASON_THEMES: Record<number, SeasonTheme> = {
  1: {
    id: 'season_1_graveyard_dusk',
    name: 'Eerie Dusk',
    levels: [1, 8],
    skyTop: '#24143D',
    skyMid: '#4A2666',
    skyBottom: '#7E4575',
    bossSkyTop: '#140924',
    bossSkyMid: '#2B1340',
    bossSkyBottom: '#4C1D42',
    moonFill: '#F3ECFF',
    moonCrater: '#CBB8E6',
    moonGlow: 'rgba(233, 213, 255, 0.24)',
    fogColor: 'rgba(216, 180, 254, 0.22)',
    farHillFill: '#311B4D',
    midHillFill: '#2A223D',
    groundFill: '#2E303D',
    roadFill: '#7D6A8A',
    roadPebble: '#5D4C6A',
    propDark: '#1F1629',
    propMid: '#493D54',
    eyeColor: '#FDE047',
    outline: '#160B21',
  },
};

export function getSeasonThemeForLevel(level: number): SeasonTheme {
  for (const theme of Object.values(SEASON_THEMES)) {
    if (level >= theme.levels[0] && level <= theme.levels[1]) {
      return theme;
    }
  }
  return SEASON_THEMES[1];
}
