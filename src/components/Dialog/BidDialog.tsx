import { useState,useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, ChevronUp } from 'lucide-react';
import DatePicker from 'react-datepicker';
import { useQueryClient } from '@tanstack/react-query';
import { getConfig } from '../../Utils/config'
import { fetchRoster } from '../../api/fsrApi'
import { getApiBaseURL, getApiHeader, parseDuration } from '../../Utils/helper';
import { useAppConfig } from '../../context/ConfigProvider';

import 'react-datepicker/dist/react-datepicker.css';

interface BidDialogProps {
  onClose: () => void;
  order: any; // You can define a proper Player type/interface here
  onBidSubmit?: () => void;  // ? to make optional
  existingBid?: any;
}

const BidDialog: React.FC<BidDialogProps> = ({ onClose, order , onBidSubmit , existingBid }) => {

  const [bidPrice, setBidPrice] = useState('');
  const [expiryDate, setExpiryDate] = useState<Date | null>(null);
  const { order_type, app_locale, market_type, player_limit } = getConfig();
  const [roster, setRoster] = useState(null);

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [selectedPlayerIds, setSelectedPlayerIds] = useState<string[]>([]);
  const [dropPlayerIds, setDropPlayerIds] = useState<string[]>([]); 
  const [dpDropdownOpen, setDPDropdownOpen] = useState(false);
  
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const appConfig = useAppConfig();
  
  useEffect(() => {
    const loadRoster = async () => {
      let cachedData = queryClient.getQueryData(['roster']);

      if (!cachedData) {
        // If not in cache, trigger fetch and populate cache
        try {
          cachedData = await queryClient.fetchQuery({
            queryKey: ['roster'],
            queryFn: fetchRoster,
            staleTime: 60 * 1000,
          });
        } catch (error) {
          console.error("Failed to fetch roster:", error);
          return;
        }
      }
      setRoster(cachedData);
    };

    loadRoster();
  }, [queryClient]);
  
  useEffect(() => {
    if (order) {
      //console.log('Order info received in dialog:', order);
      // optionally pre-fill form values using order info
    }
  }, [order]);

  
   // ✅ Auto-set expiry date on mount
  useEffect(() => {
  if (!expiryDate) {
    const newExpiry = new Date();
    if ( appConfig?.league_settings?.rapid_order ){
      //newExpiry.setDate(newExpiry.getDate() + durationMs);
      newExpiry.setTime(newExpiry.getTime() + parseDuration(appConfig?.league_settings.rapid_order_on_market));
    }else {
      const [hours, minutes, seconds] = appConfig?.league_settings.order_expiry_time.split(':').map(Number);
      newExpiry.setHours(hours || 0, minutes || 0, seconds || 0, 0);
      newExpiry.setTime(newExpiry.getTime() + parseDuration(appConfig?.league_settings?.order_on_market));
    }
    setExpiryDate(newExpiry);
  }
  }, [expiryDate]);

  useEffect(() => {
    if (existingBid) {
      setBidPrice(existingBid.bid_price.toString());
    }
  }, [existingBid]);

  const handleSubmit = async (payload: any) => {
    console.log("handleSubmit.trade.payload :",payload);
   
    const apiHeader = getApiHeader();
    try {
        const res = await fetch(`${getApiBaseURL()}/auth/user/postbid?token=${apiHeader.token}`, {
          
        method: 'POST',
        headers: apiHeader.header,
        body: JSON.stringify(payload),
      });
  
      if (!res.ok) {
        throw new Error(`Trade request failed: ${res.status}`);
      }
      const result = await res.json();
      console.log('Trade submitted:', result);
      
      //Trigger refetch on bidlist
      if (onBidSubmit) {
        onBidSubmit(); // ✅ Safe call
      }
      onClose(); // Close dialog/modal if needed
      //navigate('/roster'); // ✅ Navigate to roster page

    } catch (err) {
      console.error('Error submitting trade:', err);
      alert('Failed to submit trade offer. Please try again.');
    }
  };

  const player_list = roster?.player_list;

  return (
    <div className="fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center">
      <div className="bg-white rounded-lg shadow-lg p-6 w-[90%] max-w-md relative">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-2 right-2 text-gray-500 hover:text-red-600 text-xl"
        >
          &times;
        </button>

        <h2 className="text-lg font-semibold mb-6 text-center">Trade Offer</h2>

        {order.market_type === market_type.cash ? (
          <div className="space-y-6">
            <div
              className={`mt-4 mb-2 grid ${
                order.order_type !== order_type.outright ? 'grid-cols-4' : 'grid-cols-3'
              } gap-y-1 text-xs xs:text-xs text-gray-700 text-center`}
            >
              <div>
                <div className="font-bold text-gray-600">Ask Price</div>
                <div className="text-gray-600">${order.ask_price}</div>
              </div>
              {order.order_type !== order_type.outright && (
                <div>
                  <div className="font-bold text-gray-600">Period</div>
                  <div className="text-gray-600">{order.offer_duration}</div>
                </div>
              )}
              <div>
                <div className="font-bold text-gray-600">Best Bid</div>
                <div className="text-gray-600">{order?.best_bid ? `$${order.best_bid}` : '--'}</div>
              </div>
              <div>
                <div className="font-bold text-gray-600">Expires</div>
                <div className="text-gray-600">
                  {order?.order_expiry
                    ? (() => {
                        try {
                          const [dateTimePart] = order.order_expiry.split(/ [A-Z]{3,4}$/);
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

            <div>
              <label htmlFor="bidPrice" className="block px-4 mb-4 text-left font-medium w-full">
                Bid Price
              </label>
              <div className="flex px-4 justify-start items-center w-full relative">
                <span className="absolute left-2 text-gray-500">$</span>
                <input
                  id="bidPrice"
                  type="number"
                  value={bidPrice}
                  onChange={(e) => setBidPrice(e.target.value)}
                  placeholder="Enter your bid"
                  className="border pl-6 pr-2 py-1 w-3/4 rounded"
                  disabled={new Date() > new Date(order.order_expiry)}
                />
              </div>
            </div>
          </div>
          ) : 
          (
          <div>
            <div>
              <div>
                <label htmlFor="trading_player" className="block mb-1 text-left text-gray-700 font-medium w-full">
                  Select your Player to bid 
                </label>              
              </div>
              {/* debug print in render
              <div>
                {roster ? (
                  <pre>{JSON.stringify(roster, null, 2)}</pre>
                ) : (
                  <div>Roster not available in cache yet.</div>
                )}
              </div>
              */}
                {Array.isArray(player_list) && player_list.length > 0 && (
                  <div className="mt-2">
                    {/* ✅ Display selected player names */}
                    {selectedPlayerIds.length > 0 && (
                      <div className="mb-2 text-sm text-blue-700 font-medium">
                        Selected Players :{" "}
                        {player_list
                          .filter((p) => selectedPlayerIds.includes(p.player_id))
                          .map((p) => `${p.name} (${p.primary_position})`)
                          .join(", ")}
                      </div>
                    )}

                    <div className="relative">
                      {/* Dropdown button */}
                      <button
                        type="button"
                        className="w-full text-left px-4 py-2 border rounded flex justify-between items-center bg-white shadow"
                        onClick={() => setDropdownOpen((prev) => !prev)}
                      >
                        <span>
                          {selectedPlayerIds.length > 0
                            ? `${selectedPlayerIds.length} player(s) selected`
                            : 'Select players'}
                        </span>
                        {dropdownOpen ? (
                          <ChevronUp className="w-4 h-4 text-gray-600" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-gray-600" />
                        )}
                      </button>

                      {/* Dropdown menu */}
                      {dropdownOpen && (
                        <div className="absolute z-10 mt-1 w-full max-h-48 overflow-y-auto bg-white border rounded shadow-lg">
                          {player_list.map((p) => {
                            const isChecked = selectedPlayerIds.includes(p.player_id);
                            return (
                              <label
                                key={p.player_id}
                                className="flex items-center px-3 py-2 hover:bg-gray-100 cursor-pointer"
                              >
                                <input
                                  type="checkbox"
                                  className="form-checkbox text-blue-600 mr-2"
                                  checked={isChecked}
                                  onChange={() => {
                                    setSelectedPlayerIds((prev) =>
                                      isChecked
                                        ? prev.filter((id) => id !== p.player_id)
                                        : [...prev, p.player_id]
                                    );
                                  }}
                                />
                                <span className="text-sm text-gray-800">
                                  {p.name} ({p.primary_position})
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                )}
                </div>
                <div>
                  <div>
                    <label htmlFor="trading_player" className="block mt-8 mb-1 text-left text-red-700 font-medium w-full">
                      Roster is full. A player must be dropped on accept.
                    </label>  
                    <label htmlFor="trading_player" className="block mt-0 mb-1 text-left text-gray-700 font-medium w-full">
                      Select your Player to drop.
                    </label>              
                  </div>
                  {/*
                  <div>
                    {roster ? (
                      <pre>{JSON.stringify(appConfig?.league_settings, null, 2)}</pre>
                      
                    ) : (
                      <div>Roster not available in cache yet.</div>
                    )}
                  </div>
                  */}
                    {Array.isArray(player_list) && 
                      (player_list.length >= (appConfig?.league_settings?.player_limit) ? 
                                              (appConfig?.league_settings?.player_limit) : player_limit ) 
                      && (
                        <div className="mt-2">
                        {/* ✅ Display selected player names */}
                        {dropPlayerIds.length > 0 && (
                          <div className="mb-2 text-sm text-blue-700 font-medium">
                            Players to drop :{" "}
                            {player_list
                              .filter((p) => dropPlayerIds.includes(p.player_id))
                              .map((p) => `${p.name} (${p.primary_position})`)
                              .join(", ")}
                          </div>
                        )}

                        <div className="relative">
                          {/* Dropdown button */}
                          <button
                            type="button"
                            className="w-full text-left px-4 py-2 border rounded flex justify-between items-center bg-white shadow"
                            onClick={() => setDPDropdownOpen((prev) => !prev)}
                          >
                            <span>
                              {dropPlayerIds.length > 0
                                ? `${dropPlayerIds.length} player(s) selected`
                                : 'Select players'}
                            </span>
                            {dpDropdownOpen ? (
                              <ChevronUp className="w-4 h-4 text-gray-600" />
                            ) : (
                              <ChevronDown className="w-4 h-4 text-gray-600" />
                            )}
                          </button>

                          {/* Dropdown menu */}
                          {dpDropdownOpen && (
                            <div className="absolute z-10 mt-1 w-full max-h-48 overflow-y-auto bg-white border rounded shadow-lg">
                              {player_list.map((p) => {
                                const isSelected = selectedPlayerIds.includes(p.player_id);
                                const isChecked = dropPlayerIds.includes(p.player_id);

                                return (
                                  <label
                                    key={p.player_id}
                                    className={`flex items-center px-3 py-2 ${
                                              isSelected ? 'cursor-not-allowed text-gray-400' : 'hover:bg-gray-100 cursor-pointer'
                                    }`}
                                  >
                                    <input
                                      type="checkbox"
                                      className="form-checkbox text-blue-600 mr-2"
                                      checked={isChecked}
                                      disabled={isSelected}
                                      onChange={() => {
                                        if (isSelected) return; // don't allow toggle if disabled
                                        setDropPlayerIds((prev) =>
                                          isChecked
                                            ? prev.filter((id) => id !== p.player_id)
                                            : [...prev, p.player_id]
                                        );
                                      }}
                                    />
                                    <span className="text-sm text-gray-800">
                                      {p.name} ({p.primary_position})
                                    </span>
                                  </label>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                  )}
                </div>
            </div>
          )
        }

        {new Date() > new Date(order.order_expiry) ? (
              <div className="px-4 mt-2 text-center text-sm text-red-600 font-medium">
                Offer expired. Not accepting bids
              </div>
        )
        :(
          <div className="flex justify-center mt-6">
            <button
              onClick={() => {
                const payload = {
                  league_key: roster?.league_info?.league_key,
                  order_id: order.order_id,
                  player_id: order.player_info.player_id,
                  player_fsrteam_id: order.player_fsrteam_id,
                  player_list: selectedPlayerIds,
                  drop_player_list: dropPlayerIds,
                  order_type: order.order_type,
                  market_type: order.market_type,
                  bidPrice,
                };
                handleSubmit(payload);
              }}
              className="mt-4 w-1/2 bg-blue-600 text-white py-2 rounded hover:bg-blue-700"
            >
              Submit
            </button>
          </div>
        )}
      </div>
    </div>
  );

};

export default BidDialog;
