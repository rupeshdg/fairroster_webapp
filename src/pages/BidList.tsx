import {useEffect, useState} from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../authContext';
import { jwtDecode } from 'jwt-decode';
import { Edit, Trash2 } from 'lucide-react';
import { getApiHeader,getApiBaseURL } from '../Utils/helper';
import { getConfig } from '../Utils/config'
import TradeDialog  from '../components/Dialog/TradeDialog'
import RepoDialog  from '../components/Dialog/RepoDialog'
import BidDialog from '../components/Dialog/BidDialog'

interface BidInfo {
  bid_id: number,
  bidder_team : string,
  bid_price : number,
  bid_at : string,
  is_my_bid: boolean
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
  const {  app_locale, order_type, app_colors } = getConfig();

  const [currentTime, setCurrentTime] = useState(() => new Date().toLocaleTimeString(app_locale, { hour12: false }));
  const token = localStorage.getItem('app_jwt');
  const isMobile = /Mobi|Android/i.test(navigator.userAgent);
  //receive s state
  const order = location.state?.order;

  const [showTradeModal, setShowTradeModal] = useState(false);
  const [showRepoModal, setShowRepoModal] = useState(false);
  const [showBidModal, setShowBidModal] = useState(false);
  const [editBid, setEditBid] = useState<BidInfo | null>(null);
  
  const fetchBids = async () => {
    const apiHeader = getApiHeader();

    if (!apiHeader.token) {
      throw new Error("Missing JWT token");
    }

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

  const handleCandelOrder = async (order) => {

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
        navigate('/roster'); // ✅ Navigate to repo market page
      }

    } catch (err) {
      console.error('Error cancelling order:', err);
      alert('Failed to cancel order. Please try again.');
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

  if (loading || !data) {
    return <div className="p-4 text-center text-gray-500">Loading bids...</div>;
  }

  const orderInfo = data.order_info;
  const bidList = orderInfo.bid_list;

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
          return (
           <div className="px-4 py-3 bg-white shadow-md">
            <div className="flex justify-center gap-4">
              <button 
                onClick={() => handleCandelOrder(order)}
                className="bg-orange-500 text-white px-6 py-2 rounded"
              >
                Take Player Off Market
              </button>
            </div>           
          </div>
          );
        }            
  }

  return (
    <div className="flex flex-col min-h-screen">
      <div className="flex-1 overflow-y-auto bg-white px-2 py-2">
        <div className="text-center p-0">
          <div className="flex flex-col items-center w-full">
            <div className="font-bold text-sm text-gray-600 text-center">Active Bids for</div>
          </div>
          <div>
                <div className="font-bold text-xl text-blue-600 text-center">{orderInfo.player_name}</div>
          </div>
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
                <div className="text-gray-600">{orderInfo.ask_price}</div>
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
                </tr>
              </thead>
              <tbody>
                {[...bidList]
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
                    return parseDate(b.bid_at) - parseDate(a.bid_at);
                  })
                  .map((bid: BidInfo, index: number) => (
                    <tr key={index} className="border-t">
                      <td className="p-1">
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
                      <td className="p-1">{bid.bid_price}</td>
                      {/*
                        <td className="p-1 break-words">{bid.bidder_team.toUpperCase()}</td>
                      */}
                      <td className="p-1 text-center flex gap-2 items-center justify-center">
                        <Edit
                            size={16}
                            className={`${
                              order.is_on_team || !bid.is_my_bid
                                    ? 'text-gray-400 cursor-not-allowed'
                                    : 'text-blue-600 hover:text-blue-800 cursor-pointer'
                            }`}
                            onClick={() => {
                              if (order.is_on_team || !bid.is_my_bid) {
                                 
                                return;
                              }                              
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
                              if (order.is_on_team || !bid.is_my_bid) {
                                return;
                              }
                              handleCancelBid(bid);
                            }}
                          />
                      </td>
                    </tr>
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
