import {useEffect, useState, Fragment} from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../authContext';
import { jwtDecode } from 'jwt-decode';
import { fetchRoster, getPlayerStatsHeader } from '../api/fsrApi';
import { getApiBaseURL, getApiHeader} from '../Utils/helper';
import { Player } from '../api/Interfaces';
import { getConfig } from '../Utils/config'
import { LeagueConfig } from '../context/AppConfigCache';
import { useAppConfig } from '../context/ConfigProvider';
import { getAppConfig } from '../Utils/storage';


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


const RosterScreen = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, setUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const queryClient = useQueryClient();
  const [currentConfig, setCurrentConfig] = useState<LeagueConfig | null>(null);

  //const [data, setData] = useState<PlayerData[] | null>(null);
  const token = localStorage.getItem('app_jwt');
  const isMobile = /Mobi|Android/i.test(navigator.userAgent);
  const { app_colors, app_locale } = getConfig();
  const appConfig= useAppConfig();
  
  const statGroups = getPlayerStatsHeader().groups;
  const statHeaderList = getPlayerStatsHeader().header;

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
      const stored = getAppConfig();
      if (stored) {
        setCurrentConfig(stored);
      }
  }, []);
  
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

  const handleRefreshStat = async () => {
  
      const apiHeader = getApiHeader();
      try {
          const res = await fetch(`${getApiBaseURL()}/auth/user/refreshstat?token=${apiHeader.token}`, {
            
          method: 'GET',
          headers: apiHeader.header,
        });
    
        if (!res.ok) throw new Error(`SynStat request failed: ${res.status}`);
        const result = await res.json();

        //Invalidate/delete cache
        queryClient.removeQueries({ queryKey: ['roster'] });    //clear roster cache of earlier league

        navigate('/roster'); // ✅ Navigate to market page
  
      } catch (err) {
        console.error('Error SynStat ', err);
        alert('SynStat Failed . Please try again.');
      }
    };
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
  
  if (data && !data.player_list ) {
    return <div className="p-4 text-center text-gray-500">Draft Pending...</div>;
  }

  const manager = data.manager;
  const team = data.team_info[0];
  const league = data.league_info;
  const players = data?.player_list;
  console.log("player?.player_stats :",players[0].player_stats);

  if ( !currentConfig?.game_settings?.player_order || currentConfig?.game_settings?.player_order === undefined ) {
    navigate('/home');
  }
  const player_order = currentConfig.game_settings?.player_order.join(', ') || null;

  return (
    <div className="flex flex-col min-h-screen bg-white px-0">
      {/* Header */}      
      <div className="text-center p-2">
          <div className="flex justify-center items-center gap-4">
            <h1 className="text-xl font-semibold text-blue-600">
              {team.team_name} Roster
            </h1>
            <button
              onClick={handleRefreshStat}
              className="text-xs bg-orange-500 hover:bg-orange-600 text-white px-3 py-1 rounded"
            >
              Refresh Stats
            </button>
          </div>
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

      {/* Table */}
        <div className="overflow-x-auto px-0 sm:px-4">
        <table className="w-full table-fixed text-[10px] sm:text-xs border rounded-lg">
          <thead>
            {/* Category Row */}
            <tr className="bg-white-300 text-gray-700 text-center text-[10px]">
              {statGroups.map((group, idx) => {
                const category = Object.keys(group)[0];
                const abbrs = group[category];
                return (
                  <th key={idx} colSpan={abbrs.length} className="p-1 border border-gray-400">
                    {category}
                  </th>
                );
              })}
            </tr>

            {/* Abbreviation Row */}
            <tr className="bg-white-100 text-blue-800 text-light text-center text-[9px]">
              {statHeaderList.map((header, i) => (
                <th key={i} className="p-1 border border-gray-400">
                  {header.abbr}
                </th>
              ))}
            </tr>
        </thead>
        <tbody>
        {[...players]
          .filter((p) => player_order.includes(p.position))
          .sort((a, b) => {
            const posA = player_order.indexOf(a.position);
            const posB = player_order.indexOf(b.position);
            if (posA !== posB) return posA - posB;
            return parseFloat(b.points || '0') - parseFloat(a.points || '0');
          })
          .map((player, index) => {
            const isOnMarket = player.is_on_market === true;
            const rowProps = isOnMarket
              ? {
                  onClick: () => isMobile && handlePlayerClick(player, players),
                  onDoubleClick: () => !isMobile && handlePlayerClick(player, players),
                }
              : {
                  onClick: () => isMobile && handlePlayerClick(player, players),
                  onDoubleClick: () => !isMobile && handlePlayerClick(player, players),
            };

            let statArray = [];
            try {
              statArray = JSON.parse(player?.player_stats || '[]');
            } catch (e) {
              console.error("Failed to parse player_stats", e);
            }

            return (
              <Fragment key={player.player_id || index}>
                {/* Player Info Row */}
                <tr
                  className={`border-t ${
                    isOnMarket
                      ? 'cursor-pointer'
                      : player.is_borrowed
                      ? 'text-red-600 cursor-pointer'
                      : 'cursor-pointer hover:bg-gray-100'
                  }`}
                  style={isOnMarket ? { backgroundColor: app_colors.is_on_market } : undefined}
                  {...rowProps}
                >
                  <td colSpan={statHeaderList.length} className="p-2">
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-y-1 text-[10px] text-gray-700 text-center">
                      <div><span className="font-bold">Name: </span> {player.name}</div>
                      <div><span className="font-bold">Team: </span> {player.player_team.toUpperCase()}</div>
                      <div><span className="font-bold">Position: </span> {player.position}</div>
                      <div><span className="font-bold">Points: </span> {player.points ? parseFloat(player.points).toFixed(2) : '- -'}</div>
                      <div><span className="font-bold">Rank: </span> - -</div>
                      <div>
                        <span className="font-bold">Return:</span>{" "}
                        {player.return_date ? (() => {
                          try {
                            const [dateTimePart] = player.return_date.split(/ [A-Z]{3,4}$/);
                            const [datePart, timePart] = dateTimePart.split(' ');
                            const [month, day, year] = datePart.split('-');
                            const isoString = `${year}-${month}-${day}T${timePart}`;
                            const parsedDate = new Date(isoString);
                            if (isNaN(parsedDate.getTime())) return 'Invalid Date';
                            return parsedDate
                              .toLocaleString(app_locale, { month: '2-digit', day: '2-digit' })
                              .replace(',', '-')
                              .replace(' ', '');
                          } catch {
                            return 'Invalid Date';
                          }
                        })() : '- -'}
                      </div>
                    </div>
                  </td>
                </tr>

                {/* Stat Row */}
                <tr className="text-center text-blue-800 text-[10px] border-b"
                  style={isOnMarket ? { backgroundColor: app_colors.is_on_market } : undefined}
                >
                  {statHeaderList.map((header, i) => {
                    const stat = statArray.find(
                      (s) => s.display_category?.toLowerCase() === header.category?.toLowerCase() && s.stat_abbr === header.abbr
                    );
                    return (
                      <td key={i} className="p-1 ">
                        {stat?.stat_value ?? '-'}
                      </td>
                    );
                  })}
                </tr>
              </Fragment>
            );
          })}
          </tbody>
        </table>
      </div>
    );
    

 

};

export default RosterScreen;
