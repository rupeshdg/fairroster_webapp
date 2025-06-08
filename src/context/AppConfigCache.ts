
interface GameSettings {
  player_order: string[];
  player_stats: {}
}

interface LeagueSettings {
  rapid_order: boolean;
  order_expiry_time: string;
  order_on_market: string;
  rapid_order_on_market: string;
  player_limit: number;
}

export interface AppConfig {
  game_code: string;
  league_id: number;
  league_key: string;
  game_settings: GameSettings;
  league_settings: LeagueSettings; 
}

let appConfigCache: AppConfig | null = null;

export const getCachedAppConfig = () => appConfigCache;

export const setCachedAppConfig = (config: AppConfig) => {
  appConfigCache = config;
};
