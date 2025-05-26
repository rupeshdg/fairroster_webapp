import { useAppConfig } from '../src/context/ConfigProvider.tsx';

const LeagueHeader = () => {
  const appConfig = useAppConfig();

  return (
    <div className="text-sm text-gray-600">
      <p>Game: {appConfig.game_code.toUpperCase()}</p>
      <p>League ID: {appConfig.league_id}</p>
      <p>League Key: {appConfig.league_key}</p>
      <p>Player Order: {appConfig.game_settings.player_order.join(', ')}</p>
    </div>
  );
};
