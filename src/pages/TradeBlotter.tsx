import {Fragment , useEffect, useState, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../authContext';
import { jwtDecode } from 'jwt-decode';
import { getApiHeader,getApiBaseURL } from '../Utils/helper';
import { getConfig } from '../Utils/config'
import { LeagueConfig } from '../context/AppConfigCache';
import { getAppConfig } from '../Utils/storage';


interface tradeInfo {
  bidder_team : string,
  bid_price : number,
  bid_at : string,
  bid_status: string
};

interface LeagueInfo {
  league_name: string,
  season: string,
  game_code: string,
  manager: string
}

interface TradeInfo {
  trade_id: number,
  order_id: number,
  order_type: string, 
  market_type: string,
  orderby_type: string,
  player_team_abbr: string,
  winner_team_abbr: string,
  player_name: string,
  player_id : number,
  player_fsrteam_id: number,
  ask_price: number,
  bid_price: number,
  offer_duration: string, 
  trade_date: string,  
  ordered_at : string,
  is_on_team : boolean,
  bid_list : tradeInfo
}

interface MarketList {
  league_info: LeagueInfo,
  trade_list: [
    TradeInfo
  ]
}

const TradeBlotterScreen = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, setUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const queryClient = useQueryClient();
  const {  app_locale, bo_status, app_colors, order_type } = getConfig();

  const [currentTime, setCurrentTime] = useState(() => new Date().toLocaleTimeString(app_locale, { hour12: false }));
  const token = localStorage.getItem('app_jwt');
  const isMobile = /Mobi|Android/i.test(navigator.userAgent);

  const [showTradeModal, setShowTradeModal] = useState(false);
  const [showRepoModal, setShowRepoModal] = useState(false);
  const [showBidModal, setShowBidModal] = useState(false);
  const [expandedTrade, setExpandedTrade] = useState<number | null>(null);
  const [currentConfig, setCurrentConfig] = useState<LeagueConfig | null>(null);
  const [configReady, setConfigReady] = useState(false);
  const [selectedTypes, setSelectedTypes] = useState<string[]>([order_type.player_vs_cash, order_type.player_vs_player, order_type.outright]);
  
  const [searchTerm, setSearchTerm] = useState('');
  const [highlightPlayerId, setHighlightPlayerId] = useState<string | null>(null);
  const highlightedRowRef = useRef<HTMLTableRowElement>(null);
  

  
  const toggleTrade = (tradeId: number) => {
    setExpandedTrade(prev => (prev === tradeId ? null : tradeId));
  };

  const fetchTrades = async (config: LeagueConfig) => {
    const apiHeader = getApiHeader();

    if (!apiHeader.token) {
      throw new Error("Missing JWT token");
    }

    console.log("fetchTrades, currentConfig: ", config);

    const params = new URLSearchParams({
      token: apiHeader.token,
      game_name: config?.game_name.toString(),
      league_key: config?.league_key.toString(),
      season: config?.season.toString()
    });

    const res = await fetch(`${getApiBaseURL()}/auth/user/tradeb?${params.toString()}`, {
      headers: apiHeader.header,
    });

    if (!res.ok) {
      throw new Error(`Failed to fetch bids: ${res.status}`);
    }

    const result = await res.json();
    return result.trades;
  };



  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['trades', currentConfig?.league_key], // Use config as part of key
    queryFn: () => fetchTrades(currentConfig!),      // 🔐 safe to use now
    enabled: !!user && !!configReady && !!currentConfig, // wait until it's ready
    cacheTime: 0,
    staleTime: Infinity,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
});

  // ❌ This may run before config is ready, causing confusion
  /*
  useEffect(() => {
      refetch(); // fetch when the order is loaded
  }, []);
  */

  useEffect(() => {
      const stored = getAppConfig();
      console.log("TradeBlotter.useEffect.stored :", stored);
      if (stored) {
        setCurrentConfig(stored);
      }
  }, []);
  //Ensure you call setConfigReady(true) only when stored and user both exist:
  useEffect(() => {
    if (currentConfig) {
      setConfigReady(true);
    }
  }, [currentConfig]);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date().toLocaleTimeString(app_locale, { hour12: false }));
    }, 1000);
    return () => clearInterval(interval);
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

  const handleCandelOrder = () => {
    console.log("Inside handleCandelOrder...pending work")
  }

  const handleCheckboxChange = (type: string) => {
    setSelectedTypes((prev) => prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]);
  };


  if (loading || !data) {
    return <div className="p-4 text-center text-gray-500">Loading trade history...</div>;
  }

  if (data && !data.trade_list) {
    return <div className="p-4 text-center text-gray-500">No trades found for the league...</div>;
  }
  const league = data.league_info;
  const tradeList = data.trade_list;
  const filteredTrades = tradeList.filter((trade) => selectedTypes.includes(trade.order_type));

  return (
    <div className="flex flex-col min-h-screen">
      <div className="flex-1 overflow-y-auto bg-white px-2 py-2">
        <div className="text-center p-0">
          <h1 className="text-xl font-semibold text-blue-600">Trade Blotter</h1>
            <div className={`mt-2 mb-2 grid grid-cols-4 gap-y-1 text-xs xs:text-xs text-gray-700 text-center`}>
              <div>
                <div className="font-bold text-gray-600">League</div>
                <div className="text-gray-600">{league.league_name}</div>
              </div>
              <div>
                <div className="font-bold text-gray-600">Game</div>
                <div className="text-gray-600">{league.game_code.toUpperCase()}</div>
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
            <div className="mt-4 flex flex-wrap justify-center gap-4 text-xs sm:text-sm text-blue-700">
            <label className="flex items-center gap-1">
              <input type="checkbox" className="accent-blue-600" checked={selectedTypes.includes(order_type.player_vs_cash)} onChange={() => handleCheckboxChange(order_type.player_vs_cash)} /> Player vs Cash
            </label>
            <label className="flex items-center gap-1">
              <input type="checkbox" className="accent-blue-600" checked={selectedTypes.includes(order_type.player_vs_player)} onChange={() => handleCheckboxChange(order_type.player_vs_player)} /> Player vs Player
            </label>
            <label className="flex items-center gap-1">
              <input type="checkbox" className="accent-blue-600" checked={selectedTypes.includes(order_type.outright)} onChange={() => handleCheckboxChange(order_type.outright)} /> Outright
            </label>
          </div>
        </div>
        <div className="mb-4 mt-4 px-2 flex justify-center">
        <input
          type="text"
          placeholder="Search trade by player name"
          value={searchTerm}
          onChange={(e) => {
            const selectedName = e.target.value;
            setSearchTerm(selectedName);

            const found = filteredTrades.find(p => p.player_name.toLowerCase() === selectedName.toLowerCase());

            if (found) {
              setHighlightPlayerId(found.player_id);   // ✅ Mark player for highlight
              setTimeout(() => {
                highlightedRowRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
              }, 100); // slight delay for DOM expansion
            }
          }}
          className="w-full sm:w-1/2 px-4 py-2 border border-gray-300 rounded shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-300 text-sm"
          list="player-suggestions"
        />
        <datalist id="player-suggestions">
          {[...filteredTrades]
            .filter((player, index, self) =>
              player.player_name.toLowerCase().includes(searchTerm.toLowerCase()) &&
              index === self.findIndex(p => p.player_id === player.player_id) // unique only
            )
            .map((player) => (
              <option key={player.player_id} value={player.player_name} />
            ))}
        </datalist>
      </div>
        {tradeList && tradeList.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="min-w-full mt-2 table-auto border-collapse text-xs sm:text-sm">
              <thead className="bg-teal-100">
                <tr className="text-left">
                  <th className="p-1">Trade Date</th>
                  <th className="p-1">Player</th>
                  <th className="p-1">Owner</th>
                  <th className="p-1">Winner</th>
                  <th className="p-1">Txn Type</th>
                  <th className="p-1 text-center"> </th>
                </tr>
              </thead>
              <tbody>
              {/* {[...tradeList] */}
                {filteredTrades
                  .filter(
                      (p) =>
                        p.player_name.toLowerCase().includes(searchTerm.toLowerCase())
                    )
                  .sort((a, b) => {
                    const parseDate = (str) => {
                      if (!str) return 0;
                      try {
                        const [dateTimePart] = str.split(/ [A-Z]{3,4}$/);
                        const [datePart, timePart] = dateTimePart.split(' ');
                        const [month, day, year] = datePart.split('-');
                        const isoString = `${year}-${month}-${day}T${timePart}`;
                        return new Date(isoString).getTime() || 0;
                      } catch {
                        return 0;
                      }
                    };
                    return parseDate(b.trade_date) - parseDate(a.trade_date);
                  })
                  .map((trade: TradeInfo, index: number) => (
                    <Fragment key={index}>
                      <tr
                        className={`border-b ${expandedTrade === trade.trade_id ? 'bg-blue-50' : ''}`}
                      >
                        <td className="p-1">
                          {(() => {
                            try {
                              const [dateTimePart] = trade.trade_date.split(/ [A-Z]{3,4}$/);
                              const [datePart, timePart] = dateTimePart.split(' ');
                              const [month, day, year] = datePart.split('-');
                              const isoString = `${year}-${month}-${day}T${timePart}`;
                              const parsedDate = new Date(isoString);
                              if (isNaN(parsedDate.getTime())) return 'Invalid Date';
                              return parsedDate.toLocaleString(app_locale, {
                                month: '2-digit',
                                day: '2-digit',
                                //hour: '2-digit',
                                //minute: '2-digit',
                                //hour12: false,
                              }).replace(',', '-').replace(' ', '');
                            } catch {
                              return 'Invalid Date';
                            }
                          })()}
                        </td>
                        <td className="p-1">{trade.player_name}</td>
                        <td className="p-1">{trade.player_team_abbr.toUpperCase()}</td>
                        <td className="p-1 text-green-600 font-bold">{trade.winner_team_abbr.toUpperCase()}</td>
                        <td className="p-1">{trade.order_type.toUpperCase()==='OUTRIGHT'?'OTR':trade.order_type.toUpperCase()}</td>
                        <td className="p-1 text-blue-600 cursor-pointer text-center" onClick={() => toggleTrade(trade.trade_id)}>
                          {expandedTrade === trade.trade_id ? '▲' : '▼'}
                        </td>
                      </tr>

                      {expandedTrade === trade.trade_id && (
                        <tr>
                          <td colSpan={7} className="p-2 bg-yellow-50">
                            {trade.bid_list && trade.bid_list.length > 0 ? (
                              <table className="w-full table-fixed text-xs border-collapse">
                                <thead className="bg-yellow-100 text-left">
                                  <tr>
                                    <th className="p-1 w-1/4">Team</th>
                                    <th className="p-1 w-1/4">{trade?.market_type.toLowerCase()==='player'?'Player':'Bid Price'}</th>
                                    <th className="p-1 w-1/4">Status</th>
                                    <th className="p-1 w-1/4">Bid Time</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {trade.bid_list.map((bid, idx) => (
                                    <tr key={idx} className="border-t"
                                    style={bid.bid_status === bo_status.accepted ? { backgroundColor: app_colors.winning_bid } : {}}
                                    >
                                      <td className="p-1">{bid.bidder_team}</td>
                                      {/*For PVP, display player name instead of bid priceq */}
                                      <td className="p-1">{trade?.market_type.toLowerCase()==='player'?bid.player_name:bid.bid_price}</td>                                      
                                      <td className="p-1">{bid.bid_status}</td>
                                      <td className="p-1">
                                        {(() => {
                                          try {
                                            const [dateTimePart] = bid.bid_at.split(/ [A-Z]{3,4}$/);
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
                                        })()}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            ) : (
                              <div className="text-gray-500 text-sm p-2">No bids found</div>
                            )}
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  ))}
              </tbody>
            </table>
          </div>
        ) : null }
      </div>
    </div>
  );
};

export default TradeBlotterScreen;
