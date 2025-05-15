import {useEffect, useState} from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../authContext';
import { jwtDecode } from 'jwt-decode';
import { getApiHeader,getApiBaseURL } from '../Utils/helper';
import { getConfig } from '../Utils/config'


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
  orderby_type: string,
  orderby_id: string,
  order_status: string,   
  team_abbr: string,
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
  player_info: Player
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
  const {  app_locale, order_type, app_colors } = getConfig();

  const [currentTime, setCurrentTime] = useState(() => new Date().toLocaleTimeString(app_locale, { hour12: false }));
  const token = localStorage.getItem('app_jwt');
  const isMobile = /Mobi|Android/i.test(navigator.userAgent);
  const [selectedTypes, setSelectedTypes] = useState<string[]>([order_type.player_vs_cash, order_type.player_vs_player, order_type.outright]);


  const fetchMarket = async () => {
    const apiHeader = getApiHeader();
    if (!apiHeader.token) throw new Error("Missing JWT token");
    const res = await fetch(`${getApiBaseURL()}/auth/user/market?token=${apiHeader.token}`, {
      headers: apiHeader.header,
    });
    if (!res.ok) throw new Error(`Failed to fetch market: ${res.status}`);
    return (await res.json()).market_orders;
  };

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['market'],
    queryFn: fetchMarket,
    //cacheTime: 30 * 60 * 1000,
    staleTime: Infinity,
    cacheTime: 0,           // 🔥 Disable cache
    //staleTime: 0,           // 🔥 Always considered stale
    refetchOnMount: true,
    refetchOnWindowFocus: true,
    enabled: !!user
  });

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
          navigate('/market', { replace: true });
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
    if ( order.is_on_team || order.bid_count ) {
      navigate(`/bids/${order.order_id}`, { state: { order } });
    }
    else {
      //const player = order.player_info;
      //console.log("Market.handlePlayerClick.player: ",player);
      navigate(`/player/${order.player_id}`, { state: { order } });
    }
  };

  const handleCheckboxChange = (type: string) => {
    setSelectedTypes((prev) => prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]);
  };

  if (loading || !data) {
    return <div className="p-4 text-center text-gray-500">Loading market...</div>;
  }

  const league = data.league_info;
  const orderList = data.order_list;
  const filteredOrders = orderList.filter((order) => selectedTypes.includes(order.order_type));

  return (
    <div className="flex flex-col min-h-screen bg-white px-0 sm:px-2">
      <div className="text-center p-0">
        <div className="flex flex-col items-center w-full">
          <h1 className="text-xl font-semibold text-blue-600 text-center">Market</h1>
        </div>
        <div className="mt-1 flex justify-center gap-8 sm:gap-8 text-xs xs:text-xs text-gray-700">
          <span className="text-purple-600">League : {league.name}</span>
          <span className="text-purple-600">Commissioner : {league.manager}</span>
          <span className="text-purple-600">Season : {league.season}</span>
        </div>
        <div className="mt-2 flex flex-wrap justify-center gap-4 text-xs sm:text-sm text-blue-700">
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

      <div className="overflow-x-auto">
        <table className="min-w-full mt-2 table-auto border-collapse text-xs sm:text-sm">
          <thead className="bg-teal-100">
            <tr className="text-left">
              <th className="p-1 whitespace">Team</th>
              <th className="p-1 whitespace">Name</th>
              <th className="p-1 whitespace">Duration</th>
              <th className="p-1 whitespace">Ask</th>
              <th className="p-1 whitespace">Best Bid</th>
              <th className="p-1 whitespace"># Bids</th>
              <th className="p-1 whitespace">Bid Time</th> 
              <th className="p-1 whitespace">Expiry</th>              
            </tr>
          </thead>
          <tbody>
            {filteredOrders.map((order: OrderInfo, index: number) => 
            {
              const isOnTeam = order.is_on_team === true;
              return (
              <tr 
                key={index} 
                className={`border-t ${
                    isOnTeam
                      ? `cursor-not-allowed`
                      : 'cursor-pointer hover:bg-gray-100'
                  }`}
                  style={isOnTeam ? { backgroundColor: app_colors.is_on_market } : {}}
                  onClick={() => isMobile && handlePlayerClick(order)}
                  onDoubleClick={() => !isMobile && handlePlayerClick(order)}
              >
                <td className="p-1 break-words">{order.team_abbr.toUpperCase()}</td>
                <td className="p-1">{order.player_name}</td>
                <td className="p-1">{order.offer_duration!=='0' ? order.offer_duration : '--'}</td>
                <td className="p-1">{order.ask_price}</td>
                <td className="p-1">{order?.best_bid || '--'}</td>
                <td className="p-1">{order?.bid_count || '--'}</td>
                <td className="p-1">{order?.last_bid_at || '--'}</td>
                <td className="p-1">
                  {order?.order_expiry ? new Date(order.order_expiry).toLocaleString(app_locale, {
                    month: '2-digit',
                    day: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: false,
                  }).replace(',', '-').replace(' ', '') : null}
                </td>
              </tr>
            )})}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Market;
