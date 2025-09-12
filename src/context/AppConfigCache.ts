import {PlayerStats} from '../api/Interfaces'

interface GameSettings {
  player_order: string[];
  player_stats: [PlayerStats]
}

interface LeagueSettings {
  rapid_order: boolean;
  order_expiry_time: string;
  order_on_market: string;
  rapid_order_on_market: string;
  player_limit: number;
}

export interface LeagueConfig {
  game_code: string;
  game_name: string;
  league_id: number;
  league_key: string;
  league_name: string;
  season: string,
  game_settings: GameSettings;
  league_settings: LeagueSettings; 
}

export interface AppConfig {
  league_config : [LeagueConfig]
}

let appConfigCache: AppConfig | null = null;

export const getCachedAppConfig = () => appConfigCache;

export const setCachedAppConfig = (config: AppConfig) => {
  appConfigCache = config;
};
