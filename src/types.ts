export interface BuilderEntry {
  rank: number;
  builder: string;
  volume: number;
  activeUsers: number;
  verified: boolean;
  builderLogo: string;
}

export interface LeaderboardData {
  ALL: BuilderEntry[];
  DAY: BuilderEntry[];
  WEEK: BuilderEntry[];
  MONTH: BuilderEntry[];
}

export interface HandleMapping {
  handle: string;
  builderName: string;
}

export interface CachedLeaderboard {
  data: LeaderboardData;
  fetchedAt: number;
}
