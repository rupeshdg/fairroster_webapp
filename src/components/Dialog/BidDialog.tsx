import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, ChevronUp } from 'lucide-react';
import DatePicker from 'react-datepicker';
import { useQueryClient } from '@tanstack/react-query';
import { getConfig } from '../../Utils/config';
import { fetchRoster } from '../../api/fsrApi';
import { getApiBaseURL, getApiHeader, parseDuration } from '../../Utils/helper';
import { useAppConfig } from '../../context/ConfigProvider';
import 'react-datepicker/dist/react-datepicker.css';

interface BidDialogProps {
  onClose: () => void;
  order: any;
  onBidSubmit?: () => void;
  existingBid?: any;
}

const BidDialog: React.FC<BidDialogProps> = ({ onClose, order, onBidSubmit, existingBid }) => {
  const [bidPrice, setBidPrice] = useState('');
  const [expiryDate, setExpiryDate] = useState<Date | null>(null);
  const { order_type, app_locale, market_type, player_limit } = getConfig();
  const [roster, setRoster] = useState<any>(null);

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [selectedPlayerIds, setSelectedPlayerIds] = useState<string[]>([]);
  const [dropPlayerIds, setDropPlayerIds] = useState<string[]>([]);
  const [dpDropdownOpen, setDPDropdownOpen] = useState(false);

  const [rosterFull, setRosterFull] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const appConfig = useAppConfig();

  useEffect(() => {
    if (order) {
      // optionally pre-fill form values using order info
    }
  }, [order]);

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

  // Compute expiry after roster/appConfig
  useEffect(() => {
    if (!roster || !appConfig) return;

    const leagueKey = roster?.league_info?.league_key;

    const l_appConfig = Array.isArray(appConfig)
      ? appConfig.find((cfg) => cfg?.league_key === leagueKey) ?? null
      : appConfig;

    if (!l_appConfig?.league_settings) return;

    const ls = l_appConfig?.league_settings;
    const now = new Date();

    if (ls.rapid_order) {
      const dur = ls.rapid_order_on_market ?? '0m';
      now.setTime(now.getTime() + parseDuration(dur));
    } else {
      const timeStr = ls.order_expiry_time ?? '23:59:59';
      const [h = 0, m = 0, s = 0] = timeStr.split(':').map((n) => Number(n) || 0);
      now.setHours(h, m, s, 0);
      const dur = ls.order_on_market ?? '0m';
      now.setTime(now.getTime() + parseDuration(dur));
    }

    setExpiryDate(now);
  }, [roster, appConfig]);

  // Pre-fill bid price if editing
  useEffect(() => {
    if (existingBid) {
      setBidPrice(existingBid.bid_price.toString());
    }
  }, [existingBid]);

  // ✅ Detect if roster is full
  useEffect(() => {
    if (!Array.isArray(roster?.player_list)) return;
    const limit = appConfig?.league_settings?.player_limit || player_limit;
    
    console.log("roster limit :",limit);
    console.log("roster player length :",roster.player_list.length);
    
    setRosterFull(roster.player_list.length >= limit);
  }, [roster, appConfig, player_limit]);

  const handleSubmit = async (payload: any) => {
    console.log('handleSubmit.trade.payload :', payload);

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

      if (onBidSubmit) onBidSubmit();
      onClose();
    } catch (err) {
      console.error('Error submitting trade:', err);
      alert('Failed to submit trade offer. Please try again.');
    }
  };

  const player_list = roster?.player_list;
  //console.log('BigDialog.Roster.Player_List :', player_list);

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

        <h2 className="text-lg font-semibold mb-6 text-center">Prepare Bid to send</h2>

        {/* ======== CASH TRADE ======== */}
        {order.market_type === market_type.cash ? (
          <div className="space-y-6">
            {/* Price section */}
            <div
              className={`mt-4 mb-2 grid ${
                order.order_type !== order_type.outright ? 'grid-cols-4' : 'grid-cols-3'
              } gap-y-1 text-xs text-gray-700 text-center`}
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
                <div className="text-gray-600">
                  {order?.best_bid ? `$${order.best_bid}` : '--'}
                </div>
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
                        } catch {
                          return 'Invalid Date';
                        }
                      })()
                    : null}
                </div>
              </div>
            </div>

            {/* Bid price */}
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
        ) : (
          /* ======== PLAYER TRADE ======== */
          <div>
            <label
              htmlFor="trading_player"
              className="block mb-1 text-left text-gray-700 font-medium w-full"
            >
              Select your Player to bid
            </label>

            {Array.isArray(player_list) && player_list.length > 0 && (
              <div className="mt-2">
                {selectedPlayerIds.length > 0 && (
                  <div className="mb-2 text-sm text-blue-700 font-medium">
                    Selected Players:{' '}
                    {player_list
                      .filter((p) => selectedPlayerIds.includes(p.player_id))
                      .map((p) => `${p.name} (${p.primary_position})`)
                      .join(', ')}
                  </div>
                )}

                <div className="relative">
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
        )}

        {/* ======== DROP PLAYER SECTION (if roster full) ======== 
        {
          (() => {
            
              console.log("rosterFull : [", rosterFull ,"]");  
              console.log("order.order_type : [", order.order_type.trim() ,"]");
              console.log("order_type.pvp : [", order_type.player_vs_player ,"]");
              console.log("player_list : ", Array.isArray(player_list));
              console.log("selectedPlayerIds : ", Array.isArray(selectedPlayerIds));
              console.log("selectedPlayerIds.length : ", selectedPlayerIds.length);
              console.log("playeorder.player_list.length_list : ", (order?.player_list||0));
              console.log("Condition-order_type : ", (order.order_type?.toLowerCase() === order_type.pvp?.toLowerCase())); 
              console.log("Condition-1 : ",  (
                                                rosterFull &&
                                                (
                                                  Array.isArray(order?.player_list)
                                                    ? (
                                                        Array.isArray(selectedPlayerIds) &&
                                                        selectedPlayerIds.length > order.player_list.length
                                                      )
                                                    : true // if order.player_list not an array, treat as valid (true)
                                                )
                                              ));
              console.log("Condition-2 : ", (
                                            Array.isArray(player_list)
                                              ? (
                                                  (player_list.length + ((Array.isArray(order?.player_list) ? order.player_list.length : 0))
                                                    - selectedPlayerIds.length   
                                                  ) 
                                                  >
                                                  ((appConfig?.league_settings?.player_limit ?? player_limit) || 0)
                                                )
                                              : false
                                          ));
                                                                                                  
                  return null;
                })()
              }
            */}

          { (
              (
                rosterFull &&
                (
                  Array.isArray(order?.player_list)
                    ? (
                        Array.isArray(selectedPlayerIds) &&
                        selectedPlayerIds.length > order.player_list.length
                      )
                    : true // if order.player_list not an array, treat as valid (true)
                )
              )
              ||
              (
                Array.isArray(player_list)
                  ? (
                      (player_list.length + ((Array.isArray(order?.player_list) ? order.player_list.length : 0))
                                                    - selectedPlayerIds.length   
                      ) 
                      >
                      ((appConfig?.league_settings?.player_limit ?? player_limit) || 0)
                    )
                  : false
              )
            )

          && (
          <div>
            <label
              htmlFor="drop_player"
              className="block mt-8 mb-1 text-left text-red-700 font-medium w-full"
            >
              Roster is full. A player must be dropped on accept.
            </label>
            <label
              htmlFor="drop_player"
              className="block mt-0 mb-1 text-left text-gray-700 font-medium w-full"
            >
              Select your Player to drop.
            </label>

            <div className="mt-2">
              {dropPlayerIds.length > 0 && (
                <div className="mb-2 text-sm text-blue-700 font-medium">
                  Players to drop:{' '}
                  {player_list
                    ?.filter((p) => dropPlayerIds.includes(p.player_id))
                    .map((p) => `${p.name} (${p.primary_position})`)
                    .join(', ')}
                </div>
              )}
              <div className="relative">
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

                {dpDropdownOpen && (
                  <div className="absolute z-10 mt-1 w-full max-h-48 overflow-y-auto bg-white border rounded shadow-lg">
                    {player_list
                      ?.filter((p) => !p.is_on_market) // ✅ show only players NOT on market
                      .map((p) => {
                      const isSelected = selectedPlayerIds.includes(p.player_id);
                      const isChecked = dropPlayerIds.includes(p.player_id);
                      return (
                        <label
                          key={p.player_id}
                          className={`flex items-center px-3 py-2 ${
                            isSelected
                              ? 'cursor-not-allowed text-gray-400'
                              : 'hover:bg-gray-100 cursor-pointer'
                          }`}
                        >
                          <input
                            type="checkbox"
                            className="form-checkbox text-blue-600 mr-2"
                            checked={isChecked}
                            disabled={isSelected}
                            onChange={() => {
                              if (isSelected) return;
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
          </div>
        )}

        {/* ======== VALIDATION MESSAGE ======== */}
        {validationError && (
          <div className="mt-4 text-center text-sm text-red-600 font-medium">
            {validationError}
          </div>
        )}

        {/* ======== SUBMIT ======== */}
        {new Date() > new Date(order.order_expiry) ? (
          <div className="px-4 mt-8 text-center text-sm text-red-600 font-medium">
            Offer expired. Not accepting bids
          </div>
        ) : (
          <div className="flex justify-center mt-6">
            <button
              onClick={() => {
                setValidationError(null);

                // ✅ Validation
                if (rosterFull) {
                  if (
                    dropPlayerIds.length > 0 &&
                    dropPlayerIds.length < selectedPlayerIds.length
                  ) {
                    setValidationError('Must select equal number of players to drop.');
                    return;
                  }
                }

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
