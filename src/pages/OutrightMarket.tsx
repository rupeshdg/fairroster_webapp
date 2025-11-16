import {useEffect, useState, useRef, Fragment } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useAuth } from '../authContext';
import { jwtDecode } from 'jwt-decode';
import { getApiHeader,getApiBaseURL } from '../Utils/helper';
import { getConfig } from '../Utils/config'
import { LeagueConfig } from '../context/AppConfigCache';
import { getAppConfig } from '../Utils/storage';


interface Player {
  is_accepting_bid: boolean,
  is_on_team: boolean,
  is_on_market: boolean,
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
  uniform_number : string,
  headshots: string,
  points : string  
};

interface LeagueInfo {
  name: string,
  season: string,
  manager: string
}

interface OrderInfo {
  order_id: number,
  order_type: string, 
  market_type: string,
  inititor_id: string,
  order_status: string,   
  team_abbr: string,
  initiator_abbr: string,
  player_name: string,
  player_id : number,
  ask_price: number,
  best_bid: number,  
  bid_count: number,
  last_bid_at: string,
  offer_duration: string,
  start_date: string, 
  end_date: string, 
  order_expiry: string,  
  ordered_at : string,
  is_on_team : boolean,
  player_info: Player,
  player_list: [Player],
  bid_player_list: [Player]
}

interface MarketList {
  league_info: LeagueInfo,
  order_list: [
    OrderInfo
  ]
}

const Market = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, setUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const queryClient = useQueryClient();
  const {  app_locale, order_type, app_colors, market_type } = getConfig();

  const [currentTime, setCurrentTime] = useState(() => new Date().toLocaleTimeString(app_locale, { hour12: false }));
  const token = localStorage.getItem('app_jwt');
  const isMobile = /Mobi|Android/i.test(navigator.userAgent);
  const [selectedTypes, setSelectedTypes] = useState<string[]>([market_type.cash, market_type.player]);
  const [expandedRows, setExpandedRows] = useState<Record<number, boolean>>({});
  const [currentConfig, setCurrentConfig] = useState<LeagueConfig | null>(null);
  const [configReady, setConfigReady] = useState(false);
  const rowRefs = useRef<Record<string, HTMLTableRowElement | null>>({});
  const refreshMarket = location.state?.refreshMarket;
  const highlightPlayerId = location.state?.highlightPlayerId;

  const fetchMarket = async () => {
    const apiHeader = getApiHeader();
    if (!apiHeader.token) throw new Error("Missing JWT token");
   
    let l_appConfig: any = {};
    if (Array.isArray(currentConfig) && currentConfig.length > 0) {
      l_appConfig = currentConfig[0];
    }
    else {
      l_appConfig = currentConfig;
    }
    const params = new URLSearchParams({
      token: apiHeader.token,
      game_name: l_appConfig?.game_name.toString(),
      league_key: l_appConfig?.league_key.toString(),
      season: l_appConfig?.season.toString()
    });

    const res = await fetch(`${getApiBaseURL()}/auth/user/otrmarket?token=${params.toString()}`, {
      headers: apiHeader.header,
    });
    if (!res.ok) throw new Error(`Failed to fetch otrmarket: ${res.status}`);
    return (await res.json()).market_orders;
  };

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['otrmarket'],
    queryFn: fetchMarket,
    cacheTime: 0,           // 🔥 Disable cache
    staleTime: 0,   // 60*1000 = 1min stale , 0 means Always considered stale
    refetchOnMount: true,
    refetchOnWindowFocus: true,
    enabled: (!!user && !!configReady)
  });

  useEffect(() => {
      const stored = getAppConfig();
      console.log("OutrightMarket.useEffect.stored :", stored);
      if (stored) {
        setCurrentConfig(stored);
        setConfigReady(true);
      }else{
        setConfigReady(false);
      }
  }, []);

  
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date().toLocaleTimeString(app_locale, { hour12: false }));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  //both state refreshMarket & highlightPlayerId from home or playerprofile page after bid submit
  useEffect(() => {
  if (refreshMarket) {
    refetch(); // or however you reload market data
  }
  }, [refreshMarket]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const token = params.get('token');

    const handleToken = () => {
      if (token) {
        try {
          const decoded: any = jwtDecode(token);
          localStorage.setItem('app_jwt', token);
          setUser(decoded);
          navigate('/otrmarket', { replace: true });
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

  const handlePlayerClick = (order: OrderInfo) => {
    //Player vs PLayer
    //Player vs Cash
    //Outright
    if ( order.is_on_team || order.bid_count || 
        (order.market_type === market_type.player && order.player_list?.length > 1)
    ) {
      navigate(`/bids/${order.order_id}`, { state: { order } });
    }
    else {
      //Pass fromState received from Home to PlayerProfile
      navigate(`/player/${order.player_id}`, { state: { order  } });
    }
  };

  const handlePlayerListClick = (player) => {
    //Pass fromState received from Home to PlayerProfile
    navigate(`/player/${player.player_id}`, { state: { player  } });
  };
  

  const handleCheckboxChange = (type: string) => {
    setSelectedTypes((prev) => prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]);
  };

  const toggleExpanded = (id: number) => {
    setExpandedRows(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };
  
  if (loading || !data) {
    return <div className="p-4 text-center text-gray-500">Loading outright market...</div>;
  }
  if (data && !data.order_list) {
    return <div className="p-4 text-center text-gray-500">No outright orders found...</div>;
  }
  //console.log("OTRMarket.data :",data);

  const league = data?.league_info || null;
  const orderList = data?.order_list || null;
  if (!orderList || orderList === null ) {
    return <div className="p-4 text-center text-red-500">No open orders in market...</div>;
  }
  const filteredOrders = orderList.filter((order) => selectedTypes.includes(order.market_type));

  

  return (
    <div className="flex flex-col min-h-screen bg-white px-0 sm:px-2">
      <div className="text-center p-0">
        <div className="mt-2 flex flex-col items-center w-full">
          <h1 className="text-xl font-semibold text-blue-600 text-center">Players Outright Trading</h1>
        </div>
        
        <div className="mt-2 mb-2 grid grid-cols-3 gap-y-1 text-xs xs:text-xs text-gray-700 text-center">
          <div>
            <div className="font-bold text-gray-600">League</div>
            <div className="text-gray-600">{league.name}</div>
          </div>
          <div>
            <div className="font-bold text-gray-600">Season</div>
            <div className="text-gray-600">{league.season}</div>
          </div>
          <div>
            <div className="font-bold text-gray-600">Commissioner</div>
            <div className="text-gray-600">{league.manager}</div>
          </div>          
        </div>      

        <div className="mt-4 mb-2 flex flex-wrap justify-center gap-12 text-xs sm:text-sm text-blue-700">
          <label className="flex items-center gap-1">
            <input type="checkbox" className="accent-blue-600" checked={selectedTypes.includes(market_type.cash)} onChange={() => handleCheckboxChange(market_type.cash)} /> Cash
          </label>
          <label className="flex items-center gap-1">
            <input type="checkbox" className="accent-blue-600" checked={selectedTypes.includes(market_type.player)} onChange={() => handleCheckboxChange(market_type.player)} /> Player
          </label>          
        </div>

      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full mt-2 table-auto border-collapse text-xs sm:text-sm">
          <thead className="bg-teal-100">
            <tr className="text-left">
              <th className="p-1 whitespace">Owner</th>
              <th className="p-1 whitespace">Player</th>     
              <th className="p-1 whitespace">Initiator</th>                          
              <th className="p-1 whitespace">Bid</th>
              <th className="p-1 whitespace">Ask</th>
              <th className="p-1 whitespace">#Bids</th>
              {/*<th className="p-1 whitespace">Bid Time</th> */}
              <th className="p-1 whitespace">Expires</th>  
              {/*<th className="p-1 text-center"> </th>  */}          
            </tr>
          </thead>
          <tbody>
            {filteredOrders.map((order: OrderInfo, index: number) => {
              const isOnTeam = order.is_on_team === true;

              return (
                <Fragment key={index}>
                  <tr
                    id={`player-${order.player_id}`}
                    ref={(el) => {
                      if (el) rowRefs.current[order.player_id] = el;
                    }}
                    style={isOnTeam ? { backgroundColor: app_colors.is_on_market } : {}}
                    onClick={() => isMobile && handlePlayerClick(order)}
                    onDoubleClick={() => !isMobile && handlePlayerClick(order)}
                    className={`border-t ${
                      isOnTeam ? 'cursor-not-allowed' : 'cursor-pointer hover:bg-gray-100'
                    } ${highlightPlayerId === order.player_id ? 'bg-yellow-100' : ''}`}
                  >
                    <td className="p-1 break-words">
                      {order.team_abbr.toUpperCase()}
                      
                    </td>
                    <td className="p-1">
                      <div className="flex items-center">
                        {/*Disabled the player dropdown on market screen with <0 , enable it with > 1 */}
                        {(order.market_type === 'player' && order.player_list?.length < 0) && (
                          <span
                            className="mr-2 text-blue-600 hover:text-blue-800 cursor-pointer"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleExpanded(order.player_id);
                            }}
                          >
                            {expandedRows[order.player_id] ? (
                              <ChevronUp size={16} />
                            ) : (
                              <ChevronDown size={16} />
                            )}
                          </span>
                        )}
                        <span>
                          {order.player_list?.length > 1
                            ? order.player_list.reduce((max, p) =>
                                p.points > max.points ? p : max
                              ).name
                            : order.player_name}
                        </span>
                      </div>
                    </td>
                    <td className="p-1 break-words">{order.inititor_abbr.toUpperCase()}</td>
                    <td className="p-1">
                            {(order.market_type === market_type.player && order?.bid_player_list) ? (
                              (
                              <>
                                {
                                  order.bid_player_list.reduce((max, p) =>
                                    p.points > max.points ? p : max
                                  ).name
                                }
                                {order.bid_player_list.length > 1 && (
                                  <> +({order.bid_player_list.length - 1})</>
                                )}
                              </>
                            )
                            ) :
                             (order?.best_bid || '--')
                            }
                        </td>
                    <td className="p-1">{order.market_type === market_type.player ? 
                                  (
                                      <>
                                        {
                                          order.player_list.reduce((max, p) =>
                                            p.points > max.points ? p : max
                                          ).name
                                        }
                                        {order.player_list.length > 1 && (
                                          <> +({order.player_list.length - 1})</>
                                        )}
                                      </>
                                    )
                                    : (order?.ask_price || '--')}</td>
                    <td className="p-1">{order?.bid_count || '--'}</td>
                    <td className="p-1">
                      {order?.order_expiry ? (() => {
                        try {
                          const [dateTimePart] = order.order_expiry.split(/ [A-Z]{3,4}$/);
                          const [datePart, timePart] = dateTimePart.split(' ');
                          const [month, day, year] = datePart.split('-');
                          const isoString = `${year}-${month}-${day}T${timePart}`;
                          const parsedDate = new Date(isoString);

                          if (isNaN(parsedDate.getTime())) return 'Invalid Date';
                          return parsedDate.toLocaleString(app_locale, {
                            month: '2-digit',
                            day: '2-digit',
                            hour: '2-digit',
                            minute: '2-digit',
                            hour12: false,
                          }).replace(',', '-').replace(' ', '');
                        } catch {
                          return 'Invalid Date';
                        }
                      })() : null}
                    </td>
                    {/*
                    <td className="p-1 text-blue-600 cursor-pointer text-center" >
                          {(order.market_type === 'player' && order.player_list?.length > 1) && (
                        <span
                          className="ml-2 text-blue-600 hover:text-blue-800 cursor-pointer"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleExpanded(order.player_id);
                          }}
                        >
                          {expandedRows[order.player_id] ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                        </span>
                      )}
                    </td>*/}
                  </tr>

                  {/* Collapsible row */}
                  {expandedRows[order.player_id] && (
                    <tr>
                      <td colSpan={7} className="px-8 bg-white-100 p-2">
                        <table className="w-full text-xs border mt-1">
                          <thead className="bg-blue-200">
                            <tr>
                              <th className="p-1 border">Name</th>
                              <th className="p-1 border">Team</th>
                              <th className="p-1 border">Position</th>
                              <th className="p-1 border">Points</th>
                            </tr>
                          </thead>
                          <tbody>
                            {order.player_list.map((p, idx) => (
                              <tr 
                              key={idx} 
                              className="text-gray-700"
                              id={`player-${p.player_id}`}
                              ref={(el) => {
                                if (el) rowRefs.current[p.player_id] = el;
                              }}
                              onClick={() => isMobile && handlePlayerListClick(p)}
                              onDoubleClick={() => !isMobile && handlePlayerListClick(p)}
                              >
                                <td className="p-1 border">{p.name}</td>
                                <td className="p-1 border">{p.player_team?.toUpperCase() || '--'}</td>
                                <td className="p-1 border">{p.primary_position}</td>
                                <td className="p-1 border">{p.points}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
  
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Market;
