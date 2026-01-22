export type AIDifficulty = 'easy' | 'medium' | 'hard';

export interface AIParameters {
  decisionInterval: number;     // ms between decisions
  headingErrorRange: number;    // radians of steering error
  sailTrimAccuracy: number;     // 0-1, how close to optimal trim
  speedMultiplier: number;      // final speed adjustment (applied via suboptimal decisions)
  waypointPrecision: number;    // meters, how close to mark before advancing
}

export const DIFFICULTY_PRESETS: Record<AIDifficulty, AIParameters> = {
  easy: {
    decisionInterval: 1500,
    headingErrorRange: 0.15,     // ~8 degrees
    sailTrimAccuracy: 0.6,
    speedMultiplier: 0.85,
    waypointPrecision: 25,
  },
  medium: {
    decisionInterval: 800,
    headingErrorRange: 0.08,     // ~4 degrees
    sailTrimAccuracy: 0.8,
    speedMultiplier: 0.95,
    waypointPrecision: 15,
  },
  hard: {
    decisionInterval: 300,
    headingErrorRange: 0.02,     // ~1 degree
    sailTrimAccuracy: 0.95,
    speedMultiplier: 1.0,
    waypointPrecision: 10,
  },
};

export function getAIParameters(difficulty: AIDifficulty): AIParameters {
  return DIFFICULTY_PRESETS[difficulty];
}
