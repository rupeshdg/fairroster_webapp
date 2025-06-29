import { getApiHeader,getApiBaseURL } from '../Utils/helper';
import { useAppConfig } from '../context/ConfigProvider';
import { getAppConfig } from '../Utils/storage';

export const fetchRoster = async () => {

    const apiHeader = getApiHeader();
    const appConfig = getAppConfig();  
      
    if (!apiHeader.token) {
      throw new Error("Missing JWT token");
    }
    
    //console.log("Refreshing cache..calling fetchRoster.")
    const params = new URLSearchParams({
      token: apiHeader.token,
      game_name: appConfig?.game_name.toString(),
      league_key: appConfig?.league_key.toString(),
      season: appConfig?.season.toString()
    });

    const res = await fetch(`${getApiBaseURL()}/auth/user/roster?token=${params.toString()}`, {
      headers: apiHeader.header,
    });

    if (!res.ok) throw new Error(`Failed to fetch roster: ${res.status}`);

    const results = await res.json();
    console.log("Refreshing roster cache..with.",results)
    return results.roster_data;
  };
  
export const getPlayerStatsHeader = () => {
  //const appConfig= useAppConfig();
  const appConfig = getAppConfig();  

    // Extract stat headers in correct order
    // Ensure it's an array before using flatMap
    const playerStatGroups = Array.isArray(appConfig?.game_settings?.player_stats) ? appConfig.game_settings.player_stats : [];
  
    const playerStatHeaderList = playerStatGroups.flatMap(group => {
      const category = Object.keys(group)[0];
      return group[category].map(abbr => ({ category, abbr }));
    });
  
    return {"groups": playerStatGroups, "header":playerStatHeaderList};
}