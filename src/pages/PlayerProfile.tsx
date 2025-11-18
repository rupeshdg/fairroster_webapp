import { useLocation, useParams, useNavigate , useNavigationType  } from 'react-router-dom';
import { useEffect, useState , useRef } from 'react';
import TradeDialog  from '../components/Dialog/TradeDialog'
import RepoDialog  from '../components/Dialog/RepoDialog'
import BidDialog from '../components/Dialog/BidDialog'
import TradeOfferDialog from '../components/Dialog/TradeOfferDialog'
import BorrowOfferDialog from '../components/Dialog/BorrowOfferDialog'
import { getConfig } from '../Utils/config'
import { useAppConfig } from '../context/ConfigProvider';
import { getPlayerStatsHeader } from '../api/fsrApi'

const PlayerProfileScreen = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const navigationType = useNavigationType(); // 'PUSH', 'POP', 'REPLACE'
  const { player_id } = useParams();
  
  //const player = location.state?.player;
  // Handle both types of payloads
  const player = location.state?.player || location.state?.order?.player_info;
  const order = location.state?.order;
  const league_key = location.state?.league_key;
  const player_list = location.state?.player_list || location.state?.order?.player_list;
  
  const [showTradeModal, setShowTradeModal] = useState(false);
  const [showRepoModal, setShowRepoModal] = useState(false);
  const [showBidModal, setShowBidModal] = useState(false);
  const [showTradeOfferModal, setShowTradeOfferModal] = useState(false);  
  const [showBorrowOfferModal, setShowBorrowOfferModal] = useState(false);   
  const [askPrice, setAskPrice] = useState('');
  const [expiryDate, setExpiryDate] = useState<Date | null>(null);
  const {  order_type, app_locale } = getConfig();
  const appConfig= useAppConfig();
  const initialHistoryLength = useRef(window.history.length);

  const statGroups = getPlayerStatsHeader().groups;
  const statHeaderList = getPlayerStatsHeader().header;

  useEffect(() => {
    if (!player) {
      console.warn('No player data found in route state');
      navigate('/home');
    }
  }, [player, navigate]);

  if (!player) {
    return null;
  }

  
  useEffect(() => {
    const fromHome = sessionStorage.getItem('fromHome') === 'true';
    
    
    const handleBack = () => {
      console.log("handleBack :",fromHome," , navigationType:", navigationType);
      if (fromHome) {
        sessionStorage.removeItem('fromHome');
        navigate('/home', { replace: true });
      }
    };

    const handlePopState = () => {
      console.log("handlePopState :",fromHome," , navigationType:", navigationType);
      const isGoingBack = window.history.length < initialHistoryLength.current;
      if (isGoingBack) {
        handleBack();
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Clear fromHome if user navigates manually
  /*
  useEffect(() => {
    return () => {
      sessionStorage.removeItem('fromHome');
    };
  }, []);
  */

  const handleBidSubmit = (orderType:string) => {

    if (orderType === order_type.player_vs_cash) {
      navigate('/repomarket', {
        state: {
          refreshMarket: true,
          highlightPlayerId: order.player_id, // or order.player_key
        },
      });
    }
    else if (orderType === order_type.outright) {
      navigate('/otrmarket', {
        state: {
          refreshMarket: true,
          highlightPlayerId: order.player_id, // or order.player_key
        },
      });
    }
    else{
      navigate('/home');
    }
  };

  const renderContent = () => {
    //Player vs PLayer
    //Player vs Cash
    //Outright

      //market flow
      if (player.is_accepting_bid && order ) {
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
                    onBidSubmit={() => handleBidSubmit(order.order_type)} // ✅  pass function reference as callback
                  />
                )}
            </div>
          );
        }      
      }
      else if ( player.is_on_offer  || player.is_on_bid ){
        return (
          null
       )
      }
      //Home, roster flow for non owner
      else if ( !player.is_on_team ) {
        if ( !player.is_on_market ) {
            return (
            <div className="flex justify-center gap-4 mt-6">        
              <>
                <button
                  onClick={() => setShowTradeOfferModal(true)}
                  className="bg-orange-600 text-white px-4 py-2 rounded"
                >
                  Send Trade Offer
                </button>
                {showTradeOfferModal && (
                  <TradeOfferDialog
                    onClose={() => setShowTradeOfferModal(false)}
                    player={player}
                    league_key={league_key}
                    player_list={player_list}
                  />
                )}
                <button
                  onClick={() => setShowBorrowOfferModal(true)}
                  className="bg-green-600 text-white px-4 py-2 rounded"
                >
                  Send Borrow Offer
                </button>
                {showBorrowOfferModal && (
                  <BorrowOfferDialog
                    onClose={() => setShowBorrowOfferModal(false)}
                    player={player}
                    league_key={league_key}
                    player_list={player_list}
                  />
                )}
                </>
            </div>
          )
        }
        else {
            return (
              <div className="p-4 text-center text-xl text-orange-500">Enter Bid from market...</div>
          );
        }
      }
      else if ( (player.is_on_team && player.is_on_market) || player.is_borrowed ){
        return (
          null
       )
      }
      return (
        <div className="flex justify-center gap-4 mt-6">        
          <>
            <button
              onClick={() => setShowTradeModal(true)}
              className="bg-blue-600 text-white px-4 py-2 rounded"
            >
              Trade
            </button>
            {showTradeModal && (
              <TradeDialog
                onClose={() => setShowTradeModal(false)}
                player={player}
                league_key={league_key}
                player_list={player_list}
              />
            )}

            <button
              onClick={() => setShowRepoModal(true)}
              className="bg-green-600 text-white px-4 py-2 rounded"
            >
              Lend
            </button>
            {showRepoModal && (
              <RepoDialog
                onClose={() => setShowRepoModal(false)}
                player={player}
                league_key={league_key}
                player_list={player_list}
              />
            )}
          </>
        </div>
    )
  }

  return (
    <div className="flex flex-col items-center p-4 bg-white min-h-screen">
      <h1 className="text-xl font-bold mb-2">{player.name}</h1>
      {/* Opens in new tab  
        <a href={player.player_profile_url} target="_blank" rel="noopener noreferrer">
        <img
            src={player.headshots || 'https://via.placeholder.com/100'}
            alt={`${player.name} headshot`}
            className="w-24 h-24 rounded-full border mb-4 hover:opacity-80 transition-opacity"
        />
        </a>
      */}
       {/* Opens in new window with 3/4 size  */}
        <img
            src={player.headshots || 'https://via.placeholder.com/100'}
            alt={`${player.name} headshot`}
            className="w-24 h-24 rounded-full border mb-4 hover:cursor-pointer hover:opacity-80 transition-opacity"
            onClick={() => {
                const width = window.innerWidth * 0.75;
                const height = window.innerHeight * 0.75;
                const left = window.innerWidth * 0.125;
                const top = window.innerHeight * 0.125;

                window.open(
                player.player_profile_url,
                '_blank',
                `width=${width},height=${height},top=${top},left=${left},resizable,scrollbars`
                );
            }}
        />
        {player.is_borrowed && (
          <div className="bg-blue-100 rounded-lg shadow-sm p-4 mt-2 mb-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs text-gray-700 text-center">
              <div>
                <div className="font-bold text-red-600">Status</div>
                <div className="text-gray-600">Borrowed</div>
              </div>
              <div>
                <div className="font-bold text-red-600">Type</div>
                <div className="text-gray-600">
                  {player.order_type.toUpperCase() === 'OUTRIGHT' ? 'OTR' : player.order_type.toUpperCase()}
                </div>
              </div>
              <div>
                <div className="font-bold text-red-600">Cost</div>
                <div className="text-gray-600">
                  {player.order_type.toUpperCase() !== 'PVP' ? player.borrow_cost : '--'}
                </div>
              </div>
              <div>
                <div className="font-bold text-red-600">Owner</div>
                <div className="text-gray-600">{player.borrowed_from_team}</div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 mt-4 text-xs text-gray-700 text-center">
              <div>
                <div className="font-bold text-red-600">Start Date</div>
                <div className="text-gray-600">
                  {(() => {
                    try {
                      const [dateTimePart] = player.start_date.split(/ [A-Z]{3,4}$/);
                      const [datePart, timePart] = dateTimePart.split(' ');
                      const [month, day, year] = datePart.split('-');
                      const isoString = `${year}-${month}-${day}T${timePart}`;
                      const parsedDate = new Date(isoString);
                      if (isNaN(parsedDate.getTime())) return 'Invalid Date';
                      return parsedDate.toLocaleString(app_locale, {
                        month: '2-digit',
                        day: '2-digit'
                      }).replace(',', '-').replace(' ', '');
                    } catch {
                      return 'Invalid Date';
                    }
                  })()}
                </div>
              </div>
              <div>
                <div className="font-bold text-red-600">Return Date</div>
                <div className="text-gray-600">
                  {(() => {
                    try {
                      const [dateTimePart] = player.return_date.split(/ [A-Z]{3,4}$/);
                      const [datePart, timePart] = dateTimePart.split(' ');
                      const [month, day, year] = datePart.split('-');
                      const isoString = `${year}-${month}-${day}T${timePart}`;
                      const parsedDate = new Date(isoString);
                      if (isNaN(parsedDate.getTime())) return 'Invalid Date';
                      return parsedDate.toLocaleString(app_locale, {
                        month: '2-digit',
                        day: '2-digit'
                      }).replace(',', '-').replace(' ', '');
                    } catch {
                      return 'Invalid Date';
                    }
                  })()}
                </div>
              </div>
            </div>
          </div>
        )}

        <table className="table-auto border w-full max-w-md">
            <tbody>
            {/*
            <tr><td className="bg-blue-200 p-2 font-semibold">Name</td><td className="p-2 text-blue-600 underline"><a href={player.player_profile_url} target="_blank" rel="noreferrer">{player.name}</a></td></tr>
            */}
            <tr><td className="bg-blue-200 p-2 font-semibold">Name</td><td className="p-2">{player.name}</td></tr>
            <tr><td className="bg-blue-200 p-2 font-semibold">Team</td><td className="p-2">{player.player_team_full}</td></tr>
            <tr><td className="bg-blue-200 p-2 font-semibold">Position</td><td className="p-2">{player.position}</td></tr>
            <tr><td className="bg-blue-200 p-2 font-semibold">Primary Position</td><td className="p-2">{player.primary_position}</td></tr>
            <tr><td className="bg-blue-200 p-2 font-semibold">Position Type</td><td className="p-2">{player.position_type}</td></tr>
            <tr><td className="bg-blue-200 p-2 font-semibold">Jersey Number</td><td className="p-2">{player.uniform_number}</td></tr>
            <tr><td className="bg-blue-200 p-2 font-semibold">Game Points</td><td className="p-2">{player.points}</td></tr>
            </tbody>
        </table>
        {/* debug
          <div>
            <pre>PLayer Stats</pre>
              <pre>{JSON.stringify(statGroups, null, 2)}</pre>
          </div>
        */}
        <div className="overflow-x-auto mt-2 px-0 sm:px-4">
        <table className="w-full table-fixed text-[10px] sm:text-xs border rounded-lg">
          <thead>
            {/* Category Row */}
            <tr className="bg-gray-300 text-gray-700 text-center text-[10px]">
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
            <tr className="bg-gray-100 text-gray-800 text-light text-center text-[9px]">
              {statHeaderList.map((header, i) => (
                <th key={i} className="p-1 border border-gray-400">
                  {header.abbr}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            <tr className="bg-gray-100 text-black text-light text-center text-[9px]">
              {statHeaderList.map((header, i) => {
                let statArray = [];
                try {
                  statArray = JSON.parse(player?.player_stats || '[]');
                } catch (e) {
                  console.error("Failed to parse player_stats", e);
                }

                const stat = statArray.find(
                  (s) =>
                    s.display_category?.toLowerCase() === header.category?.toLowerCase() &&
                    s.stat_abbr === header.abbr
                );

                return (
                  <td key={i} className="p-2 text-center">
                    {stat?.stat_value ?? '-'}
                  </td>
                );
              })}
            </tr>
          </tbody>
        </table>

        </div>

        <div>
          {renderContent()}
        </div>
       
    </div>
    
  );
};

export default PlayerProfileScreen;
