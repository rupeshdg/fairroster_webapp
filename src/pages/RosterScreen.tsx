import {useEffect, useState, Fragment} from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../authContext';
import { jwtDecode } from 'jwt-decode';
import { getApiHeader,getApiBaseURL } from '../Utils/helper';
import { fetchRoster } from '../api/fsrApi';
import { getConfig } from '../Utils/config'
import { useAppConfig } from '../context/ConfigProvider';

interface PlayerData {
  manager : string,
  league_info: {
    league_key : string,
    league_id : string,
    league_name: string,
    name : string,
    manager : string,
    game_code : string,
    url : string,
    season: string,
    game_settings: {},
    league_settings: {}
  },
  team_info: {    
    team_key: string,
    team_name: string,    
  },
  player_list: [
    Player
  ]
}

interface PlayerStats {
stat_id: number,
display_category : string,
stat_name: string,
stat_abbr: string,
stat_value: number
}


interface Player {
  fsr_team_id: number,
  owner_id: string,
  player_id : string,
  player_key : string,
  name : string,
  player_team : string,
  player_team_full: string,
  position : string,
  primary_position: string,
  selected_position: string,
  position_type: string,
  player_profile_url : string,
  headshots: string,
  points : string , 
  uniform_number: number,
  is_on_team: boolean,
  is_borrowed: boolean,
  borrowed_from: string,
  borrowed_from_team: string,
  is_lended: boolean,
  lended_to: string,
  lended_to_team: string,
	is_on_market: boolean,
	start_date: string,
	return_date: string,
  order_id: number,
  order_type: string,
  borrow_cost: number
  stats: [PlayerStats]
};

const RosterScreen = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, setUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const queryClient = useQueryClient();

  //const [data, setData] = useState<PlayerData[] | null>(null);
  const token = localStorage.getItem('app_jwt');
  const isMobile = /Mobi|Android/i.test(navigator.userAgent);
  const { app_colors, app_locale } = getConfig();
  const appConfig= useAppConfig();
  // Extract stat headers
  const statCategories = appConfig?.game_settings?.player_stats || {};
  const statHeaderList = Object.entries(statCategories).flatMap(([category, stats]) =>
            stats.map((abbr) => ({ category, abbr }))
  );

/*
  //moved to ./api/fsrApi.ts
  const fetchRoster = async () => {

    const apiHeader = getApiHeader();
      
    if (!apiHeader.token) {
      throw new Error("Missing JWT token");
    }
    
    //console.log("Refreshing cache..calling fetchRoster.")
    
    const res = await fetch(`${getApiBaseURL()}/auth/user/roster?token=${apiHeader.token}`, {
      headers: apiHeader.header,
    });

    if (!res.ok) throw new Error(`Failed to fetch roster: ${res.status}`);

    const results = await res.json();
    console.log("Refreshing roster cache..with.",results)
    return results.roster_data;
  };
*/  
/*
  const fetchRoster = async () => {
    const token = localStorage.getItem('app_jwt');
    if (!token) return;
  
    try {
      console.log("Fetching roster /auth/user/roster");
      const res = await fetch(`${getApiBaseURL()}/auth/user/roster`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) throw new Error('Failed to fetch roster');
      const roster = await res.json();
      console.log("Fetched roster : ", roster)
      setData(roster);
      setLoading(false); // ✅ Move here
    } catch (err) {
      console.error('Roster fetch error:', err);
      setLoading(false); // ✅ Ensure loading stops on error too
    }
  };
*/
 
  const {
    data ,
    isLoading,
    isError,
    refetch
  } = useQuery({
    queryKey: ['roster'],
    queryFn: fetchRoster,
    cacheTime: 30 * 60 * 1000,
    //staleTime: Infinity,
    //cacheTime: 0,           // Disable cache
    staleTime: 60 * 1000,           // 1min stale , 0 means Always considered stale
    enabled: !!user
  });

  useEffect(() => {
    if (!data) return;

    const currentYear = new Date().getFullYear().toString();
    const seasonYear = data.league_info.season;

    const refreshMs = seasonYear === currentYear
      ? 5 * 60 * 1000   // refresh every 5 minutes
      : 7 * 24 * 60 * 60 * 1000; // every 7 days

    const timer = setTimeout(() => {
      console.log("Stale Roster cache..refreshing ..calling refetch")
      refetch();
      
    }, refreshMs);

    return () => clearTimeout(timer);
  }, [data]);

  
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const token = params.get('token');

    const handleToken = () => {
      if (token) {
        try {
          const decoded: any = jwtDecode(token);
          localStorage.setItem('app_jwt', token);
          setUser(decoded);
          // Clean URL after storing
          navigate('/roster', { replace: true });
        } catch (err) {
          console.error('Invalid token in URL:', err);
          navigate('/', { replace: true });
        }
      } else {
        const savedToken = localStorage.getItem('app_jwt');
        if (savedToken) {
          try {
            const decoded: any = jwtDecode(savedToken);
            setUser(decoded);
          } catch (err) {
            console.error('Invalid saved token:', err);
            localStorage.removeItem('app_jwt');
            navigate('/home', { replace: true });
          }
        } else {
          // Nothing found
          navigate('/home', { replace: true });
        }
      }
      setLoading(false);
    };
 
    handleToken();
  }, [location.search, setUser, navigate]);

/*
  useEffect(() => {
    const savedRoster = localStorage.getItem('app_roster');

    if (savedRoster) {
      console.log("Using cached roster from localStorage");
      setData(JSON.parse(savedRoster));
      setLoading(false);
      return;
    }
    const fetchRoster = async () => {
      const jwtToken = localStorage.getItem('app_jwt');
      if (!jwtToken) {
        console.warn("No JWT token found in localStorage.");
        return;
      }
  
      try {
        //console.log("Sending request with token:", jwtToken);
        const res = await fetch(`${getApiBaseURL()}/auth/user/roster`, {
          headers: {
            Authorization: `Bearer ${jwtToken}`,
          },
        });
  
        if (!res.ok) throw new Error(`Failed to fetch roster: ${res.status}`);
        const results = await res.json();
        
        console.log("Setting roster on local storage:");
        localStorage.setItem('app_roster', JSON.stringify(results.roster_data));
        setData(results.roster_data);
        //console.log("Fetched roster:", data);
      } catch (err) {
        console.error('Roster fetch error:', err);
      }
    };
  
    if (user) {
      fetchRoster();
    }
  }, [user]);
  */
  
  const handlePlayerClick = (player: Player, players?: [Player]) => {
    
    const player_list =  data.player_list;
    const league_key = data.league_info.league_key;
    navigate(`/player/${player.player_id}`, { state: { player , league_key, player_list } });
  };

  if (loading || !data) {
    return <div className="p-4 text-center text-gray-500">Loading roster...</div>;
  }
  

  const manager = data.manager;
  const team = data.team_info[0];
  const league = data.league_info;
  const players = data?.player_list;

  if ( !appConfig?.game_settings?.player_order || appConfig?.game_settings?.player_order === undefined ) {
    navigate('/home');
  }

  const player_order = appConfig?.game_settings?.player_order.join(', ') || null;

  console.log("Player Order: ",appConfig?.game_settings?.player_order)
  console.log("Player Order joined : ",appConfig?.game_settings?.player_order.join(', '))

  return (
      <div className="flex flex-col min-h-screen bg-white px-0">
        {/* Header */}      
        <div className="text-center p-2">
          <h1 className="text-xl font-semibold text-blue-600">{team.team_name}</h1>
          <h1 className="text-xl font-semibold text-blue-600">Roster</h1>
            <div className={`mt-2 mb-2 grid grid-cols-3 gap-y-1 text-xs xs:text-xs text-gray-700 text-center`}>
              <div>
                <div className="font-bold text-gray-600">League</div>
                <div className="text-gray-600">{league.league_name}</div>
              </div>
              <div>
                <div className="font-bold text-gray-600">Game</div>
                <div className="text-gray-600">{league.game_code.toUpperCase()}</div>
              </div>
              <div>
                <div className="font-bold text-gray-600">Manager</div>
                <div className="text-gray-600">{manager}</div>
              </div>
            </div>
          </div>

        {/* Table */}
        <div className="overflow-x-auto px-0 sm:px-4">
          <table className="w-full table-fixed text-[10px] sm:text-xs border rounded-lg">
            <thead>
              {/* Stat Header Above */}
              <tr className="bg-blue-500 text-white text-center">
                {statHeaderList.map((header, i) => (
                  <th key={i} className="p-1 whitespace-nowrap">{header.abbr}</th>
                ))}
              </tr>
            </thead>
          </table>
          <table className="w-full table-auto text-xs sm:text-sm border rounded-lg">
            <thead className="bg-teal-100">
              
              <tr className="text-left">
                <th className="p-2 whitespace-nowrap">Name</th>
                <th className="p-2 whitespace-nowrap">Team</th>
                <th className="p-2 whitespace-nowrap">Position</th>
                <th className="p-2 whitespace-nowrap">Points</th>
                <th className="p-2 whitespace-nowrap">Rank</th>
                <th className="p-2 ">End Date</th>
              </tr>            
            
            </thead>
            <tbody>
              {[...players]
                .filter((p) => player_order.includes(p.position)) // optional: exclude unknown positions
                .sort((a, b) => {
                  const posA = player_order.indexOf(a.position);
                  const posB = player_order.indexOf(b.position);

                  if (posA !== posB) return posA - posB;

                  // same position: sort by points descending
                  const pointsA = parseFloat(a.points || '0');
                  const pointsB = parseFloat(b.points || '0');
                  return pointsB - pointsA;
                })
                .map((player: Player, index: number) => {
                  const isOnMarket = player.is_on_market === true;

                  const rowProps = isOnMarket
                    ? {}
                    : {
                        onClick: () => isMobile && handlePlayerClick(player, players),
                        onDoubleClick: () => !isMobile && handlePlayerClick(player, players),
                      };

                  return (
                    <>
                    <tr
                      key={player.player_id || index}
                      className={`border-t ${
                        isOnMarket
                          ? 'cursor-not-allowed'
                          : player.is_borrowed
                          ? 'text-red-600 cursor-pointer'
                          : 'cursor-pointer hover:bg-gray-100'
                      }`}
                      style={isOnMarket ? { backgroundColor: app_colors.is_on_market } : undefined}
                    {...rowProps}
                    >
                      <td className="p-2 break-words">{player.name}</td>
                      <td className="p-2">{player.player_team.toUpperCase()}</td>
                      <td className="p-2">{player.position}</td>
                      <td className="p-2">
                        {player?.points ? parseFloat(player.points).toFixed(2) : '- -'}
                      </td>
                      <td className="p-2">- -</td>
                      <td className="p-2">{player.return_date? (() => {
                                  try {
                                    const [dateTimePart] = player.return_date.split(/ [A-Z]{3,4}$/);
                                    const [datePart, timePart] = dateTimePart.split(' ');
                                    const [month, day, year] = datePart.split('-');
                                    const isoString = `${year}-${month}-${day}T${timePart}`;
                                    const parsedDate = new Date(isoString);
                                    if (isNaN(parsedDate.getTime())) return 'Invalid Date';

                                    return parsedDate
                                      .toLocaleString(app_locale, {
                                        month: '2-digit',
                                        day: '2-digit'
                                        //hour: '2-digit',
                                        //minute: '2-digit',
                                        //hour12: false,
                                      })
                                      .replace(',', '-')
                                      .replace(' ', '');
                                  } catch {
                                    return 'Invalid Date';
                                  }
                                })()
                                : '- -'}</td>
                    </tr>
                    <tr>
                    {/* Stat values */}
                      {statHeaderList.map((header, i) => {
                        const matchedStat = player.stats?.find(
                          (s) => s.display_category === header.category && s.stat_abbr === header.abbr
                        );
                        return (
                          <td key={i} className="p-0 text-center">
                            {matchedStat?.stat_value ?? '-'}
                          </td>
                        );
                      })}
                      </tr>
                    </>
                  );
                  
                })}
            </tbody>
          </table>
        </div>
      </div>
    );
    

 

};

export default RosterScreen;
