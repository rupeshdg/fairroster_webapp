import { useEffect, useState, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { dataTagErrorSymbol, useQuery, useQueryClient } from '@tanstack/react-query';
import { UserCircle } from 'lucide-react';
import { useAuth } from '../authContext';
import { jwtDecode } from 'jwt-decode';
import { getApiHeader, getApiBaseURL } from '../Utils/helper';
import { getConfig } from '../Utils/config'
import { Player } from '../api/Interfaces';
import { useAppConfig } from '../context/ConfigProvider';
import { LeagueConfig } from '../context/AppConfigCache';
import { setAppConfig, getAppConfig } from '../Utils/storage';

interface TeamData {
  team_key: string;
  team_name: string;
  manager: string;
  is_my_team: boolean,
  player_list: Player[];
}

interface LeagueData {
  league_data: {
    league_key: string;
    league_id: string;
    league_name: string;
    num_team: number;
    game_code: string;
    season: string;
    url: string;
    is_commissioner: boolean,
    game_settings: {},
    league_settings: {}
  };
  team_data: TeamData[];
}

const HomeScreen = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, setUser } = useAuth();
   const isMobile = /Mobi|Android/i.test(navigator.userAgent);
  const [loading, setLoading] = useState(true);
  const [expandedTeam, setExpandedTeam] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const { app_colors, order_type } = getConfig();
  const appConfig = useAppConfig();
  const [rapidOrder, setRapidOrder] = useState<boolean>(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [highlightPlayerId, setHighlightPlayerId] = useState<string | null>(null);
  const [matchedPlayer, setMatchedPlayer] = useState<any | null>(null);
  const highlightedRowRef = useRef<HTMLTableRowElement>(null);
  const [selectedConfigIndex, setSelectedConfigIndex] = useState(0);
  const [allAppConfigs, setAllAppConfigs] = useState<LeagueConfig[]>([]);
  const [currentConfig, setCurrentConfig] = useState<LeagueConfig | null>(null);
  const [configReady, setConfigReady] = useState(false);

  useEffect(() => {
    console.log("useEffect.appConfig :",appConfig);
    if (appConfig?.length > 0) {

      setAllAppConfigs(appConfig);
      const stored = getAppConfig();
      console.log("useEffect.stored :",stored);

      if (!stored) {
        console.log("useEffect.appConfig[0] :",appConfig[0]);
        setAppConfig(appConfig[0]);
        setCurrentConfig(appConfig[0]);
        setSelectedConfigIndex(0);
      } else {
        const index = appConfig.findIndex(cfg =>
        cfg.league_key === stored.league_key);
        setSelectedConfigIndex(index >= 0 ? index : 0);
        setCurrentConfig(stored);
      }
      setConfigReady(true);
    }
  }, [appConfig]);

  
  useEffect(() => {
    const stored = getAppConfig();
    if (stored) {
      setCurrentConfig(stored);
    }
  }, []);

  // clear highlight when clicking away
  useEffect(() => {
    const timer = setTimeout(() => setHighlightPlayerId(null), 5000);
    return () => clearTimeout(timer);
  }, [highlightPlayerId]);

  const toggleTeam = (teamKey: string) => {
    setExpandedTeam(prev => (prev === teamKey ? null : teamKey));
  };

  const fetchHome = async () => {
    const apiHeader = getApiHeader();
      
    if (!apiHeader.token) {
      throw new Error("Missing JWT token");
    }

    console.log("Refreshing cache..calling fetchHome..currentConfig :",currentConfig)

    const params = new URLSearchParams({
      token: apiHeader.token,
      game_name: currentConfig?.game_name.toString(),
      league_key: currentConfig?.league_key.toString(),
      season: currentConfig?.season.toString()
    });

    console.log("Callimg home with.",params.toString());
    const res = await fetch(`${getApiBaseURL()}/auth/user/home?token=${params.toString()}`, {
      headers: apiHeader.header,
    });

    if (!res.ok) throw new Error(`Failed to fetch home: ${res.status}`);

    const results = await res.json();
    console.log("Refreshing cache..with.",results)
    return results.league_info;
  };

  const {
    data,
    isLoading,
    isError,
    refetch
  } = useQuery({
    queryKey: ['home'],
    queryFn: fetchHome,
    cacheTime: 0, //30 * 60 * 1000,
    staleTime: Infinity,
    enabled: (!!user && !!configReady  ) //ensure to get executed after user & configReady set
  });

  useEffect(() => {
    if (!data) return;

    const currentYear = new Date().getFullYear().toString();
    const seasonYear = data.league_data.season;

    const refreshMs = seasonYear === currentYear
      ? 5 * 60 * 1000   // refresh every 5 minutes
      : 7 * 24 * 60 * 60 * 1000; // every 7 days

    const timer = setTimeout(() => {
      console.log("Stale cache..refreshing ..calling refetch")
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
          navigate('/home', { replace: true });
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
            navigate('/', { replace: true });
          }
        } else {
          navigate('/', { replace: true });
        }
      }
      setLoading(false);
    };

    handleToken();
  }, [location.search, setUser, navigate]);

  const handleConfigChange = (e) => {
    const index = parseInt(e.target.value);
    const selected = allAppConfigs[index];
    setSelectedConfigIndex(index);
    setCurrentConfig(selected);
    setAppConfig(selected);

    queryClient.removeQueries({ queryKey: ['home'] });      //clear old cachequeryClient.removeQueries({ queryKey: ['home'] }); // Optional: clear old cache
    queryClient.removeQueries({ queryKey: ['roster'] });    //clear roster cache of earlier league
    queryClient.removeQueries({ queryKey: ['bidlist'] });   //clear bidlist cache of earlier league
    queryClient.removeQueries({ queryKey: ['market'] });    //clear market cache of earlier league
    queryClient.removeQueries({ queryKey: ['otrmarket'] }); //clear otrmarket cache of earlier league
    queryClient.removeQueries({ queryKey: ['repomarket'] }); //clear repomarket cache of earlier league
    queryClient.removeQueries({ queryKey: ['playerlist'] }); //clear playerlist cache of earlier league
    queryClient.removeQueries({ queryKey: ['trades'] });    //clear trades cache of earlier league
 
  };

  const handlePlayerClick = (player: Player) => {
    
    //use order_type to redirect repo vs otr market
    if ( player.is_on_market && player.order_type === order_type.outright ) {
      console.log("handlePlayerClick.player:", player);
      
      sessionStorage.setItem('fromHome', 'true');
      navigate('/otrmarket', {
        state: {
          highlightPlayerId: player.player_id, // or order.player_key
        },
        replace: false, // ✅ allow browser back to work
      });
    }
    else if ( player.is_on_market && player.order_type === order_type.player_vs_cash ) {
      console.log("handlePlayerClick.player:", player);
      
      sessionStorage.setItem('fromHome', 'true');
      navigate('/repomarket', {
        state: {
          highlightPlayerId: player.player_id, // or order.player_key
        },
        replace: false, // ✅ allow browser back to work
      });
    }
    else {
      const myTeam = data.team_data.find(team => team.is_my_team === true);
      const player_list = myTeam.player_list;
      const league_key = data.league_data.league_key;
      navigate(`/player/${player.player_id}`, { state: { player, league_key, player_list } });
    }
    
  };

  // 🔁 Call backend to toggle rapid order flag
const toggleRapidOrder = async () => {
  try {
    const apiHeader = getApiHeader();
    const res = await fetch(`${getApiBaseURL()}/auth/user/switchrmarket`, {
      method: 'POST',
      headers: {
        ...apiHeader.header,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ rapid_order: !rapidOrder }),
    });

    if (!res.ok) throw new Error('Failed to update rapid order flag');

    // ✅ Refresh config from backend
    //await refreshConfig();

    setRapidOrder(!rapidOrder);

  } catch (err) {
    console.error('Toggle error:', err);
    alert('Failed to update rapid market setting.');
  }
};

  if (loading || isLoading || !data) {
    return <div className="p-4 text-center text-gray-500">Loading home...</div>;
  }

  const league = data.league_data;
  const team = data.team_data;
  const player_order = currentConfig.game_settings?.player_order.join(', ') || null;
  console.error('Home pre render data :', data);
  
  return (
    <div className="max-w-full px-4 py-2">
      
      {/* Config Dropdown */} 
      <div className="flex items-center justify-center mt-2 mb-4">
        <select
          value={selectedConfigIndex}
          onChange={handleConfigChange}
          className="border border-pruple-800 text-sm text-white rounded p-1 bg-blue-600 shadow"
        >
          {allAppConfigs.map((config, idx) => (
            <option key={config.league_key} value={idx}>
              {`${config.game_code.toUpperCase()} - ${config.season} - ${config.league_name}`}
            </option>
          ))}
        </select>
        {/* Flex container: center title, icon on right */}  
        <div className="w-6" /> {/* Left spacer same size as icon */}
          <UserCircle
            className="w-6 h-6 text-blue-700 hover:text-purple-600 cursor-pointer"
            onClick={() => navigate('/account')}
          />        
        </div>
      
      {/* League Info below 
      
      <div className={`mt-2 mb-4 grid grid-cols-3 gap-y-1 text-sm sm:text-sm text-gray-700 text-center`}>
          <div>
            <div className="font-bold text-gray-600">Game</div>
            <div className="text-gray-600">{league.game_code.toUpperCase()}</div>
          </div>
          <div>
            <div className="font-bold text-gray-600">Season</div>
            <div className="text-gray-600">{league.season}</div>
          </div>
          <div>
            <div className="font-bold text-gray-600">#Teams</div>
            <div className="text-gray-600">{league.num_team}</div>
          </div>
      </div>
      */}
       {/* 🔁 Toggle for Rapid Market */}
      <div className="px-2 flex justify-center items-center gap-2">
        <span className="text-sm text-gray-700 font-medium">Rapid Market:</span>
        <label
          className={`relative inline-flex items-center ${
            league.is_commissioner ? 'cursor-pointer' : 'cursor-not-allowed opacity-60'
          }`}
        >
          <input
            type="checkbox"
            className="sr-only peer"
            checked={rapidOrder}
            onChange={toggleRapidOrder}
            disabled={!league.is_commissioner}
          />
          <div
            className={`
              w-11 h-6 rounded-full transition-colors duration-200
              ${rapidOrder ? 'bg-green-500' : 'bg-red-500'}
            `}
          ></div>
          <div
            className={`
              absolute left-0.5 top-0.5 bg-white w-5 h-5 rounded-full transition-transform duration-200
              ${rapidOrder ? 'translate-x-full' : ''}
            `}
          ></div>
        </label>

        <span
          className={`text-sm font-semibold ${
            rapidOrder ? 'text-green-600' : 'text-red-600'
          }`}
        >
          {rapidOrder ? 'ON' : 'OFF'}
        </span>
      </div>

      <div className="mb-4 mt-4 px-2 flex justify-center">
        <input
          type="text"
          placeholder="Search player by name"
          value={searchTerm}
          onChange={(e) => {
            const value = e.target.value;
            setSearchTerm(value);

            const matched = team
              .flatMap(t =>
                t.player_list.map(p => ({ ...p, team_key: t.team_key }))
              )
              .find(p => p.name.toLowerCase().includes(value.toLowerCase()));

            setMatchedPlayer(matched || null);
            if (matched) {
              setExpandedTeam(matched.team_key);
              setHighlightPlayerId(matched.player_id);
              setTimeout(() => {
                highlightedRowRef.current?.scrollIntoView({
                  behavior: 'smooth',
                  block: 'center'
                });
              }, 100);
            } else {
              setHighlightPlayerId(null); // clear highlight if no match
            }
          }}
          
          onKeyDown={(e) => {
            if (e.key === 'Enter' && matchedPlayer) {
              setExpandedTeam(matchedPlayer.team_key);
              setHighlightPlayerId(matchedPlayer.player_id);
              setTimeout(() => {
                highlightedRowRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
              }, 100);
            }
          }}
          className="w-full sm:w-1/2 px-4 py-2 border border-gray-300 rounded shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-300 text-sm"
        />
      </div>
      {[...team]
        .sort((a, b) => (b.is_my_team === true ? 1 : 0) - (a.is_my_team === true ? 1 : 0))
        .map((team) => (
        <div
          key={team.team_key}
          className="mb-3 px-1 overflow-hidden shadow-sm"
          style={team.is_my_team ? { backgroundColor: app_colors.my_team } : {}}
        >
          <div
            className="flex justify-between items-center px-0 py-0 cursor-pointer hover:bg-gray-50"
            onClick={() => toggleTeam(team.team_key)}
            style={team.is_my_team ? { fontWeight: 'bold'} : {}}
          >
            <span className="text-blue-500 font-small hover:text-blue-800">
              {team.team_name} ({team.team_abbr})
            </span>
            <span className="text-blue-600 text-sm">
              {expandedTeam === team.team_key ? '▲' : '▼'}
            </span>
          </div>

          {expandedTeam === team.team_key && (
            <div className="px-0 py-0 overflow-x-auto">
              <table className="w-full table-fixed border text-sm">
                <thead className="bg-purple-100 text-left">
                  <tr>
                    <th className="p-1 border w-1/2">Name</th>
                    <th className="p-1 border w-1/4">Team</th>
                    <th className="p-1 border w-1/4">Position</th>
                    <th className="p-1 border w-1/4">Points</th>
                  </tr>
                </thead>
                {/* debug print in render 
                <div>
                  {team.player_list ? (
                    <pre>{JSON.stringify(player_order, null, 2)}</pre>
                  ) : (
                    <div>Roster not available in cache yet.</div>
                  )}
                </div>
                */}
                <tbody>
                  {[...team.player_list]
                    .filter(
                      (p) =>
                        player_order.includes(p.position) &&
                        p.name.toLowerCase().includes(searchTerm.toLowerCase())
                    )
                    .sort((a, b) => {
                      const posA = player_order.indexOf(a.position);
                      const posB = player_order.indexOf(b.position);

                      if (posA !== posB) return posA - posB;

                      // same position: sort by points descending
                      const pointsA = parseFloat(a.points || '0');
                      const pointsB = parseFloat(b.points || '0');
                      return pointsB - pointsA;
                    }).map((player) => (
                    <tr 
                        key={player.player_id} 
                        className={`border-t ${
                            player.is_borrowed ? 'text-red-600' : 'hover:bg-blue-100'
                          } ${player.player_id === highlightPlayerId ? 'bg-yellow-100' : ''}`}
                        style={player.is_on_market ? { backgroundColor: app_colors.is_on_market } : {}}
                        onClick={() => isMobile && handlePlayerClick(player)}
                        onDoubleClick={() => !isMobile && handlePlayerClick(player)}
                    >
                      <td className="p-1 border truncate">{player.name}</td>
                      <td className="p-1 border">{player.player_team.toUpperCase()}</td>
                      <td className="p-1 border">{player.position}</td>
                      <td className="p-1 border">{player?.points}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

export default HomeScreen;
