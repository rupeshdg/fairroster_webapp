import {useEffect, useState, useRef, Fragment} from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useAuth } from '../authContext';
import { jwtDecode } from 'jwt-decode';
import { fetchRoster } from '../api/fsrApi';
import { Edit, Trash2, CheckCircle } from 'lucide-react';
import { getApiHeader,getApiBaseURL } from '../Utils/helper';
import { getConfig } from '../Utils/config'
import { useAppConfig } from '../context/ConfigProvider';
import BidDialog from '../components/Dialog/BidDialog'

interface BidInfo {
  bid_id: number,
  bidder_team : string,
  bid_price : number,
  bid_at : string,
  is_my_bid: boolean,
  player_list: any
};

interface LeagueInfo {
  name: string,
  season: string,
  manager: string
}

interface OrderInfo {
  order_id: number,
  offer_id: number,
  order_type: string, 
  order_status: string,
  market_type: string,
  player_team_abbr: string,
  player_name: string,
  player_id : number,
  player_fsrteam_id: number,
  ask_price: number,
  bid_count: number,
  offer_duration: string,
  start_date: string, 
  end_date: string, 
  order_expiry: string,  
  ordered_at : string,
  is_on_team : boolean,
  is_expired : boolean,
  bid_list : BidInfo
}

interface MarketList {
  league_info: LeagueInfo,
  order_list: [
    OrderInfo
  ]
}

const BidListScreen = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, setUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const queryClient = useQueryClient();
  const appConfig = useAppConfig();
  const rowRefs = useRef<Record<string, HTMLTableRowElement | null>>({});

  const {  app_locale, order_status, order_type, market_type, player_limit } = getConfig();

  const [currentTime, setCurrentTime] = useState(() => new Date().toLocaleTimeString(app_locale, { hour12: false }));
  const token = localStorage.getItem('app_jwt');
  const isMobile = /Mobi|Android/i.test(navigator.userAgent);
  //receive s state
  const order = location.state?.order;
  const [roster, setRoster] = useState<any>(null);

  const [showTradeModal, setShowTradeModal] = useState(false);
  const [showRepoModal, setShowRepoModal] = useState(false);
  const [showBidModal, setShowBidModal] = useState(false);
  const [editBid, setEditBid] = useState<BidInfo | null>(null);
  const [expandedRows, setExpandedRows] = useState<Record<number, boolean>>({});
  
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [showDropDialog, setShowDropDialog] = useState(false);
  const [dropPlayerIds, setDropPlayerIds] = useState<string[]>([]);
  const [showDropPlayers , setShowDropPlayers] = useState(false);
  const [selectedBid, setSelectedBid] = useState<BidInfo | null>(null);
    
  
  const fetchBids = async () => {
    const apiHeader = getApiHeader();

    if (!apiHeader.token) {
      throw new Error("Missing JWT token");
    }

    //console.log("fetchBids.state.order : ",order);

    // Defensive checks
    if (!order?.order_id || !order?.order_type) {
      console.warn("Invalid order object:", order);
      throw new Error("Missing order ID or type");
    }

    const params = new URLSearchParams({
      token: apiHeader.token,
      order_id: order.order_id.toString(),
      order_type: order.order_type
    });

    const res = await fetch(`${getApiBaseURL()}/auth/user/cbids?${params.toString()}`, {
      headers: apiHeader.header,
    });

    if (!res.ok) {
      throw new Error(`Failed to fetch bids: ${res.status}`);
    }
   
    const result = await res.json();
    //console.log("cbids result:", result.order_bidlist);
   
    return result.order_bidlist;
  };


  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['bidlist'],
    queryFn: fetchBids,
    enabled: false,              // ✅ disable automatic fetch
    cacheTime: 0,                // (optional) no memory cache
    staleTime: 0,                // (optional) always stale
    refetchOnMount: false,       // ✅ no auto-fetch on mount
    refetchOnWindowFocus: false, // ✅ no auto-fetch on tab switch
  });

  useEffect(() => {
    if (order) {
      refetch(); // fetch when the order is loaded
    }
  }, [order]);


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

  // Fetch roster
  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        const data = await queryClient.ensureQueryData({
          queryKey: ['roster'],
          queryFn: fetchRoster,
          staleTime: Infinity, // 👈 always use cache
        });
        if (mounted) setRoster(data);
      } catch (error) {
        console.error('Failed to fetch roster:', error);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [queryClient, fetchRoster]);
  
  const handleCandelOrder = async (order:OrderInfo) => {

    const apiHeader = getApiHeader();
    const payload = {
      order_id : order.order_id,
      player_key : order.player_info.player_key
    }
    console.log("Inside handleCandelOrder.payload", payload);
    try {
        const res = await fetch(`${getApiBaseURL()}/auth/user/cancelorder?token=${apiHeader.token}`, {
        method: 'POST',
        headers: apiHeader.header,
        body: JSON.stringify(payload),
      });
  
      if (!res.ok) {
        throw new Error(`Trade request failed: ${res.status}`);
      }
      const result = await res.json();
      console.log('Order canceled :', result);
      //refetch();
      if ( order.order_type === order_type.player_vs_cash) {
        navigate('/repomarket'); // ✅ Navigate to repo market page
      }
      if ( order.order_type === order_type.outright) {
        navigate('/otrmarket'); // ✅ Navigate to repo market page
      }
      else {
        navigate('/home'); // ✅ Navigate to repo market page
      }

    } catch (err) {
      console.error('Error cancelling order:', err);
      alert('Failed to cancel order. Please try again.');
    }
  }

  const handleOrderAction = async (order:OrderInfo , action:string) => {

    const apiHeader = getApiHeader();
    const payload = {
      order_id : order.order_id,
      player_key : order.player_info.player_key,
      action_type : action
    }
    console.log("Inside handleRejectOrder.payload", payload);
    try {
        const res = await fetch(`${getApiBaseURL()}/auth/user/orderaction?token=${apiHeader.token}`, {
        method: 'POST',
        headers: apiHeader.header,
        body: JSON.stringify(payload),
      });
  
      if (!res.ok) {
        throw new Error(`Trade request failed: ${res.status}`);
      }
      const result = await res.json();
      console.log('Order Rejected :', result);
      //refetch();
      if ( order.order_type === order_type.player_vs_cash) {
        navigate('/repomarket'); // ✅ Navigate to repo market page
      }
      if ( order.order_type === order_type.outright) {
        navigate('/otrmarket'); // ✅ Navigate to repo market page
      }
      else {
        navigate('/home'); // ✅ Navigate to repo market page
      }

    } catch (err) {
      console.error('Error Rejecting order:', err);
      alert('Failed to reject order. Please try again.');
    }
  }

  const handleCancelBid = async ( bid: BidInfo) => {
    console.log("Inside handleCancelBid");
    const apiHeader = getApiHeader();
    try {
        const res = await fetch(`${getApiBaseURL()}/auth/user/cancelbid?token=${apiHeader.token}`, {
        method: 'POST',
        headers: apiHeader.header,
        body: JSON.stringify(bid),
      });
  
      if (!res.ok) {
        throw new Error(`Trade request failed: ${res.status}`);
      }
      const result = await res.json();
      console.log('Trade submitted:', result);
      refetch();
      //navigate('/roster'); // ✅ Navigate to roster page

    } catch (err) {
      console.error('Error cancelling bid:', err);
      alert('Failed to cancel bid. Please try again.');
    }
  };

  const handleAcceptBid = async ( payload: any) => {
    console.log("handleAcceptBid.repo.payload :",payload);
  
    const apiHeader = getApiHeader();
    try {
        const res = await fetch(`${getApiBaseURL()}/auth/user/postacceptbid?token=${apiHeader.token}`, {
        method: 'POST',
        headers: apiHeader.header,
        body: JSON.stringify(payload),
      });
  
      if (!res.ok) {
        throw new Error(`Bid Accept request failed: ${res.status}`);
      }
      const result = await res.json();
      console.log('Bid Accept submitted:', result);
      refetch();
      //navigate('/roster'); // ✅ Navigate to roster page

    } catch (err) {
      console.error('Error accepting bid:', err);
      alert('Failed to cancel bid. Please try again.');
    }
  
  };
  

  const handlePlayerClick = ( player ) => {
    //Pass fromState received from Home to PlayerProfile
    navigate(`/player/${player.player_id}`, { state: { player  } });
  };

  const toggleExpanded = (id: number) => {
    setExpandedRows(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };
  
  const handlePlayerListClick = (player) => {
    //Pass fromState received from Home to PlayerProfile
    navigate(`/player/${player.player_id}`, { state: { player  } });
  };
  

  if (loading || !data) {
    return <div className="p-4 text-center text-gray-500">Loading bids...</div>;
  }

  const orderInfo = data.order_info;
  const bidList = orderInfo?.bid_list;

  const renderContent = () => {
    //Player vs PLayer
    //Player vs Cash
    //Outright
    //console.log("renderContent.order : ", order)
      if (!order.is_on_team && order ) {
        if ( order.order_type === order_type.player_vs_player ) {
          return (
            <div className="flex justify-center gap-4 mt-6">
              <button 
                onClick={() => setShowBidModal(true)}
                className="bg-orange-500 text-white px-6 py-2 rounded">
                Offer Player
              </button>
              {showBidModal && (
                  <BidDialog
                    onClose={() => setShowBidModal(false)}
                    order={order}
                    onBidSubmit={() => {
                      if (editBid) {
                        handleCancelBid(editBid);
                        setEditBid(null);
                      }
                      refetch();
                      setShowBidModal(false);
                    }}
                  />
                )}
            </div>
          );
        }
        else {
          return (
            <div className="flex justify-center gap-4 mt-6">
              <button 
                onClick={() => setShowBidModal(true)}
                className="bg-orange-500 text-white px-6 py-2 rounded">
                Submit Bid
              </button>
              {showBidModal && (
                  <BidDialog
                    onClose={() => setShowBidModal(false)}
                    order={order}
                    onBidSubmit={() => {
                      if (editBid) {
                        handleCancelBid(editBid);
                        setEditBid(null);
                      }
                      refetch();
                      setShowBidModal(false);
                    }}
                  />
                )}
            </div>
          );
        }      
      }
      else {
        if ( order.order_status === order_status.pending_ack && order ) {
            return (
            <div className="px-4 py-3 bg-white shadow-md">
              <div className="flex justify-center py-4 font-bold text-xl text-blue-600 text-center">
                  This is an Unsolicated Offer by {order.team_abbr}
              </div>
              <div className="flex justify-center gap-4">
                <button 
                  onClick={() => handleOrderAction(order, 'R')}
                  className="bg-orange-500 text-white px-6 py-2 rounded"
                >
                  Reject Offer
                </button>
                  <button 
                    onClick={() => handleOrderAction(order, 'A')}
                    className="bg-green-500 text-white px-6 py-2 rounded"
                  >
                    Acknowledge Offer
                </button>
                </div>
            </div>
          );
        }
        else {
          return (
           <div className="px-4 py-3 bg-white shadow-md">
            <div className="flex justify-center gap-4">
              <button 
                onClick={() => handleOrderAction(order, 'C')}
                className="bg-orange-500 text-white px-6 py-2 rounded"
              >
                Take Player Off Market
              </button>
            </div>           
          </div>
          );
        }
      }            
  }

  return (
    <div className="flex flex-col min-h-screen">
      <div className="flex-1 overflow-y-auto bg-white px-2 py-2">
        <div className="text-center p-0">
          <div className="flex flex-col items-center w-full">
            <div className="font-bold text-sm text-gray-600 text-center">Active Bids for</div>
          </div>
  
          { (order.market_type === market_type.player && order.player_list?.length > 0 )
          ?
          (
            <div>
              <table className="w-full text-xs border mt-4">
                <thead className="bg-blue-200">
                  <tr>
                    <th className="p-1 border">Name</th>
                    <th className="p-1 border">Team</th>
                    <th className="p-1 border">Position</th>
                    <th className="p-1 border">Points</th>
                  </tr>
                </thead>
                <tbody>
                  {order.player_list.map((player, idx) => (
                    <tr 
                    key={idx} 
                    className="text-gray-700"
                    id={`player-${player.player_id}`}
                    ref={(el) => {
                      if (el) rowRefs.current[player.player_id] = el;
                    }}
                    onClick={() => isMobile && handlePlayerClick(player)}
                    onDoubleClick={() => !isMobile && handlePlayerClick(player)}
                    >
                      <td className="p-1 border">{player.name}</td>
                      <td className="p-1 border">{player.player_team?.toUpperCase() || '--'}</td>
                      <td className="p-1 border">{player.primary_position}</td>
                      <td className="p-1 border">{player.points}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            
            </div>
          )
          :( 
          <div>
              <div className="font-bold text-xl text-blue-600 text-center">{order.player_name}</div>
          </div>
          )}
          {orderInfo && (
            <div
              className={`mt-4 mb-2 grid ${
                orderInfo.order_type !== order_type.outright ? 'grid-cols-4' : 'grid-cols-3'
              } gap-y-1 text-xs xs:text-xs text-gray-700 text-center`}
            >
              <div>
                <div className="font-bold text-gray-600">Owner</div>
                <div className="text-gray-600">{orderInfo.player_team_abbr}</div>
              </div>
              {/*
              <div>
                <div className="font-bold text-gray-600">Player</div>
                <div className="text-gray-600">{orderInfo.player_name}</div>
              </div>
              */}
              {orderInfo.order_type !== order_type.outright && (
                <div>
                  <div className="font-bold text-gray-600">Period</div>
                  <div className="text-gray-600">{orderInfo.offer_duration}</div>
                </div>
              )}

              <div>
                <div className="font-bold text-gray-600">Ask Price</div>
                <div className="text-gray-600">{orderInfo?.ask_price || '--'}</div>
              </div>

              <div>
                <div className="font-bold text-gray-600">Expires</div>
                <div className="text-gray-600">
                  {orderInfo?.order_expiry
                    ? (() => {
                        try {
                          const [dateTimePart] = orderInfo.order_expiry.split(/ [A-Z]{3,4}$/);
                          const [datePart, timePart] = dateTimePart.split(' ');
                          const [month, day, year] = datePart.split('-');
                          const isoString = `${year}-${month}-${day}T${timePart}`;
                          const parsedDate = new Date(isoString);

                          if (isNaN(parsedDate.getTime())) return 'Invalid Date';

                          return parsedDate
                            .toLocaleString(app_locale, {
                              month: '2-digit',
                              day: '2-digit',
                              hour: '2-digit',
                              minute: '2-digit',
                              hour12: false,
                            })
                            .replace(',', '-')
                            .replace(' ', '');
                        } catch (err) {
                          return 'Invalid Date';
                        }
                      })()
                    : null}
                </div>
              </div>
            </div>
          )}
        </div>
        {bidList && bidList.length > 0 ? (  
          <div className="overflow-x-auto">
            <table className="min-w-full mt-2 table-auto border-collapse text-xs sm:text-sm">
              <thead className="bg-teal-100">
                <tr className="text-left">
                  <th className="p-1 whitespace-nowrap">Time</th>
                  {/* Keep the market integrity , hide bidder through this may cost platform traction & trafick.
                      <th className="p-1 whitespace">Bidding Team</th> 
                  */}
                  <th className="p-1 whitespace-nowrap">Bid</th>
                  <th className="p-1 whitespace-nowrap text-center">Actions</th>
                  <th className="p-1 text-center"> </th>        
                </tr>
              </thead>
              <tbody>
                {[...bidList]
                  .sort((a, b) => {
                    const parseDate = (str: string) => {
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
                    return parseDate(b.bid_at) - parseDate(a.bid_at);
                  })
                  .map((bid: BidInfo, index: number) => (
                    <Fragment key={bid.bid_id || index}>
                      <tr className="border-t">
                        <td className="p-1 text-xs">
                          {(() => {
                            try {
                              const [dateTimePart] = bid.bid_at.split(/ [A-Z]{3,4}$/);
                              const [datePart, timePart] = dateTimePart.split(' ');
                              const [month, day, year] = datePart.split('-');
                              const isoString = `${year}-${month}-${day}T${timePart}`;
                              const parsedDate = new Date(isoString);
                              if (isNaN(parsedDate.getTime())) return 'Invalid Date';
                              return parsedDate
                                .toLocaleString(app_locale, {
                                  month: '2-digit',
                                  day: '2-digit',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                  hour12: false,
                                })
                                .replace(',', '-')
                                .replace(' ', '');
                            } catch {
                              return 'Invalid Date';
                            }
                          })()}
                        </td>
                        <td className="p-1">
                            {bid?.bid_price ? (
                              bid.bid_price
                            ) : (
                              <>
                                {
                                  bid.player_list.reduce((max, p) =>
                                    p.points > max.points ? p : max
                                  ).name
                                }
                                {bid.player_list.length > 1 && (
                                  <> +({bid.player_list.length - 1})</>
                                )}
                              </>
                            )}
                        </td>
                        <td className="p-1 text-center">
                          <div className="flex gap-2 items-center justify-center">
                            <Edit
                              size={16}
                              className={`${
                                order.is_on_team || !bid.is_my_bid
                                  ? 'text-gray-400 cursor-not-allowed'
                                  : 'text-blue-600 hover:text-blue-800 cursor-pointer'
                              }`}
                              onClick={() => {
                                if (order.is_on_team || !bid.is_my_bid) return;
                                setEditBid(bid);
                                setShowBidModal(true);
                              }}
                            />
                            <Trash2
                              size={16}
                              className={`${
                                order.is_on_team || !bid.is_my_bid
                                  ? 'text-gray-400 cursor-not-allowed'
                                  : 'text-blue-600 hover:text-blue-800 cursor-pointer'
                              }`}
                              onClick={() => {
                                if (order.is_on_team || !bid.is_my_bid) return;
                                handleCancelBid(bid);
                              }}
                            />
                             {/* debug 
                             (() => {
                              console.log("order.is_expired : ", orderInfo.is_expired);
                              console.log("order.market_type : ", orderInfo.market_type);
                              return null;
                            })()*/}
                            {/*
                            (orderInfo.market_type === market_type.player && orderInfo.is_expired*
                            Allow to accept bid at any time.
                            */}
                            {/*
                              on Accept click
                              (roster size - player offer + player on bid > limit ) 
                              show drop player from roster 
                            */}
                            
                            {(  orderInfo.market_type === market_type.player && 
                                order.order_status !== order_status.pending_ack ) && (
                              <>
                                {/* Compute these once at render level */}
                                {(() => {
                                  const rosterSize = roster?.player_list?.length || 0;
                                  const offerCount = orderInfo?.player_list?.length || 0;
                                  const bidCount = bid?.player_list?.length || 0;
                                  const rosterLimit = appConfig?.league_settings?.player_limit || player_limit;

                                  return (
                                    <>
                                      <CheckCircle
                                        size={16}
                                        className={`${
                                          order.is_on_team
                                            ? 'text-blue-600 hover:text-blue-800 cursor-pointer'
                                            : 'text-gray-400 cursor-not-allowed'
                                        }`}
                                        onClick={() => {
                                          if (!order.is_on_team) return;

                                            // ✅ HIGHLIGHTED FIX: store clicked bid before opening dialog
                                            setSelectedBid(bid); 

                                            // ✅ if accepting bid exceeds limit, show modal
                                            if (rosterSize - offerCount + bidCount > rosterLimit) {
                                              setShowDropDialog(true);
                                              return;
                                            }

                                            // otherwise, proceed normally
                                            const payload = {
                                              order_id: orderInfo.order_id,
                                              order_type: orderInfo.order_type,
                                              bid_id: bid.bid_id,
                                              offer_id: orderInfo.offer_id,
                                            };
                                            handleAcceptBid(payload);
                                          }}
                                      />

                                      {/* ✅ Drop Player Modal */}
                                      {showDropDialog && selectedBid && (
                                        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
                                          <div className="bg-white rounded-lg shadow-lg p-6 w-[90%] max-w-md relative">
                                            {/* Close Button */}
                                            <button
                                              onClick={() => setShowDropDialog(false)}
                                              className="absolute top-2 right-2 text-gray-500 hover:text-red-600 text-xl"
                                            >
                                              &times;
                                            </button>

                                            <h3 className="text-lg font-semibold text-center mb-3 text-red-700">
                                              Roster Limit will be Exceeded
                                            </h3>

                                            {/* Dynamic message using your moved variables */}
                                            <p className="text-sm text-gray-700 text-center mb-4">
                                              Accepting this bid would exceed your roster limit.
                                              Please select{' '}
                                              <span className="font-semibold text-red-600">
                                                {rosterSize - offerCount + bidCount - rosterLimit}
                                              </span>{' '}
                                              player(s) to drop before continuing.
                                            </p>

                                            {/* Dropdown */}
                                            <div className="relative">
                                              <button
                                                type="button"
                                                className="w-full text-left px-4 py-2 border rounded flex justify-between items-center bg-white shadow"
                                                onClick={() => setDropdownOpen((prev) => !prev)}
                                              >
                                                <span>
                                                  {dropPlayerIds.length > 0
                                                    ? `${dropPlayerIds.length} player(s) selected`
                                                    : 'Select players to drop'}
                                                </span>
                                                {dropdownOpen ? (
                                                  <ChevronUp className="w-4 h-4 text-gray-600" />
                                                ) : (
                                                  <ChevronDown className="w-4 h-4 text-gray-600" />
                                                )}
                                              </button>

                                              {dropdownOpen && (
                                                <div className="absolute z-10 mt-1 w-full max-h-48 overflow-y-auto bg-white border rounded shadow-lg">
                                                  {roster?.player_list
                                                    ?.filter((p) => !p.is_on_market) // ✅ show only players NOT on market
                                                    .map((p) => (
                                                    <label
                                                      key={p.player_id}
                                                      className="flex items-center px-3 py-2 hover:bg-gray-100 cursor-pointer"
                                                    >
                                                      <input
                                                        type="checkbox"
                                                        className="form-checkbox text-blue-600 mr-2"
                                                        checked={dropPlayerIds.includes(p.player_id)}
                                                        onChange={() => {
                                                          setDropPlayerIds((prev) =>
                                                            prev.includes(p.player_id)
                                                              ? prev.filter((id) => id !== p.player_id)
                                                              : [...prev, p.player_id]
                                                          );
                                                        }}
                                                      />
                                                      <span className="text-sm text-gray-800">
                                                        {p.name} ({p.primary_position})
                                                      </span>
                                                    </label>
                                                  ))}
                                                </div>
                                              )}
                                            </div>

                                            {/* Submit Button */}
                                            <div className="flex justify-center mt-5">
                                              <button
                                                className="bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700"
                                                onClick={() => {
                                                  if (dropPlayerIds.length === 0) {
                                                    alert('Please select player(s) to drop.');
                                                    return;
                                                  }

                                                  const payload = {
                                                    order_id: orderInfo.order_id,
                                                    order_type: orderInfo.order_type,
                                                    bid_id: selectedBid.bid_id,
                                                    offer_id: orderInfo.offer_id,
                                                    drop_player_list: dropPlayerIds,
                                                  };
                                                  setShowDropDialog(false);
                                                  handleAcceptBid(payload);
                                                }}
                                              >
                                                Submit
                                              </button>
                                            </div>
                                          </div>
                                        </div>
                                      )}
                                    </>
                                  );
                                })()}
                              </>
                            )}
                          </div>
                        </td>

                        <td className="p-1 flex justify-center text-center">
                          {orderInfo.market_type === 'player' && bid.player_list?.length > 0 && (
                            <span
                              className="ml-2 text-blue-600 hover:text-blue-800 cursor-pointer"
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleExpanded(bid.bid_id);
                              }}
                            >
                              {expandedRows[bid.bid_id] ? (
                                <ChevronUp size={20} />
                              ) : (
                                <ChevronDown size={20} />
                              )}
                            </span>
                          )}
                        </td>
                      </tr>

                      {expandedRows[bid.bid_id] && (
                        <tr>
                          <td colSpan={4} className="px-8 bg-yellow-50 p-2">
                            <table className="w-full text-xs border mt-1">
                              <thead className="bg-yellow-200">
                                <tr>
                                  <th className="p-1 border">Name</th>
                                  <th className="p-1 border">Team</th>
                                  <th className="p-1 border">Position</th>
                                  <th className="p-1 border">Points</th>
                                </tr>
                              </thead>
                              <tbody>
                                {bid.player_list.map((p, idx) => (
                                  <tr
                                    key={p.player_id || idx}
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
                  ))}
              </tbody>
       
            </table>
          </div>
        ): null }           
      <div>
          {renderContent()}
      </div>
      </div>
    </div>
  );
};

export default BidListScreen;
