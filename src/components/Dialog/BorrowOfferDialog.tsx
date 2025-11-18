import { useState,useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DatePicker from 'react-datepicker';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { getConfig } from '../../Utils/config';
import { getApiBaseURL, getApiHeader, parseDuration } from '../../Utils/helper';
import { LeagueConfig } from '../../context/AppConfigCache';
import { getAppConfig } from '../../Utils/storage';
import 'react-datepicker/dist/react-datepicker.css';

interface BorrowOfferDialogProps {
  onClose: () => void;
  player: any; // You can define a proper Player type/interface here
  league_key?: string;
  player_list?: any[];
}

const BorrowOfferDialog: React.FC<BorrowOfferDialogProps> = ({ onClose, player, league_key, player_list }) => {
  const [offerAmount, setAskPrice] = useState('');
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [expiryDate, setExpiryDate] = useState<Date | null>(null);

  const [offerType, setOfferType] = useState<'cash' | 'player'>('cash');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [borrowPlayerIds, setBorrowPlayerIds] = useState<string[]>([]);  
  const [swapPlayerIds, setSwapPlayerIds] = useState<string[]>([]);

  const [currentConfig, setCurrentConfig] = useState<LeagueConfig | null>(null);
  const [configReady, setConfigReady] = useState(false);

  const { app_locale, order_type, market_type } = getConfig();
  const navigate = useNavigate();

  
  useEffect(() => {
      const stored = getAppConfig();
      console.log("TradeDialog.useEffect.stored :", stored);
      if (stored) {
        setCurrentConfig(stored);
        setConfigReady(true);
      }else{
        setConfigReady(false);
      }
  }, []);
  
  useEffect(() => {
    if (player) {
      console.log('Player received in dialog:', player);
      // optionally pre-fill form values using player info
    }
  }, [player]);

  useEffect(() => {
      if (player_list) {
        console.log('player_list received in dialog:', player_list);
        // optionally pre-fill form values using player info
      }
  }, [player_list]);
  

  // ✅ Auto-set expiry date on mount
  useEffect(() => {
  if (!expiryDate && configReady) {
    const newExpiry = new Date();
    let l_appConfig: any = {};
    if (Array.isArray(currentConfig) && currentConfig.length > 0) {
      l_appConfig = currentConfig[0];
    }
    else {
      l_appConfig = currentConfig;
    }
    if ( l_appConfig?.league_settings?.rapid_order ){
      //newExpiry.setDate(newExpiry.getDate() + durationMs);
      newExpiry.setTime(newExpiry.getTime() + parseDuration(l_appConfig?.league_settings.rapid_order_on_market));
    }else {
      const [hours, minutes, seconds] = l_appConfig?.league_settings.order_expiry_time.split(':').map(Number);
      newExpiry.setHours(hours || 0, minutes || 0, seconds || 0, 0);
      newExpiry.setTime(newExpiry.getTime() + parseDuration(l_appConfig?.league_settings?.order_on_market));
    }
    setExpiryDate(newExpiry);
  }
  }, [expiryDate, configReady]);
  
  const handleSubmit = async (payload: any) => {

    console.log("handleSubmit.repo.payload :",payload);

    const apiHeader = getApiHeader();
    try {

      let api_url = null;
      if ( payload.offer_type === market_type.cash ) {
          api_url = `${getApiBaseURL()}/auth/user/postrepo?token=${apiHeader.token}`;
      }
      else {
          api_url = `${getApiBaseURL()}/auth/user/postplayertrade?token=${apiHeader.token}`
      }

      const res = await fetch(api_url, {            
        method: 'POST',
        headers: apiHeader.header,
        body: JSON.stringify(payload),
      });
        
 
      if (!res.ok) throw new Error(`Trade request failed: ${res.status}`);
      const result = await res.json();
      console.log('Repo Trade submitted:', result);
  
      onClose(); // Close dialog/modal if needed
      navigate('/repomarket'); // ✅ Navigate to market page

    } catch (err) {
      console.error('Error submitting trade:', err);
      alert('Failed to submit repo offer. Please try again.');
    }
  };
  
  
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

        <h2 className="text-lg font-semibold mb-6 text-center">Build Repo Offer</h2>

        <div className="space-y-6">

          {/* Offer Type Radio Buttons */}
          <div className="flex gap-6 items-center">
            <label className="inline-flex items-center">
              <input
                type="radio"
                name="offerType"
                value="cash"
                checked={offerType === 'cash'}
                onChange={() => setOfferType('cash')}
                className="form-radio text-blue-600"
              />
              <span className="ml-2 text-gray-700">For Cash</span>
            </label>
            <label className="inline-flex items-center">
              <input
                type="radio"
                name="offerType"
                value="player"
                checked={offerType === 'player'}
                onChange={() => {
                  setOfferType('player');
                  setBorrowPlayerIds([player.player_id]);
                }}
                className="form-radio text-blue-600"
              />
              <span className="ml-2 text-gray-700">For Player</span>
            </label>
          </div>
          
          {/* Ask Price Field */}
          {offerType === 'cash' ? (
            <div>
              <label htmlFor="offerAmount" className="block mb-1 text-left font-medium w-full">
                Offer Amount
              </label>
                <div className="flex justify-start items-center w-full relative">
                  <span className="absolute left-2 text-gray-500">$</span>
                  <input
                    id="offerAmount"
                    type="number"
                    value={offerAmount}
                    onChange={(e) => setAskPrice(e.target.value)}
                    placeholder="Enter your offer amount"
                    className="border pl-6 pr-2 py-1 w-3/4 rounded"
                  />
                </div>
            </div>
           )
          :(<div>
              <div>
                <label htmlFor="trading_player" className="block mb-1 text-left font-medium w-full">
                  Borrowing Player : {player.name} ({player.primary_position})
                </label>
              </div>
              {/* Multi-select player dropdown */}
              {Array.isArray(player_list) && player_list.length > 0 && (
                <div className="mt-6">
                  <label className="block mb-1 text-left font-medium text-gray-700">
                    Select Player to swap (*)
                  </label>

                  <div className="relative">
                    {/* Dropdown button */}
                    <button
                      type="button"
                      className="w-full text-left px-4 py-2 border rounded flex justify-between items-center bg-white shadow"
                      onClick={() => setDropdownOpen((prev) => !prev)}
                    >
                      <span>
                        {swapPlayerIds.length > 0
                          ? `${swapPlayerIds.length} player(s) selected`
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
                        {player_list
                          ?.filter((p) => !p.is_on_market) // ✅ show only players NOT on market
                          .map((p) => {
                            const isBorrowPlayer = p.player_id === player.player_id;
                            return (
                              <label
                                key={p.player_id}
                                className={`flex items-center px-3 py-2 ${
                                  isBorrowPlayer
                                    ? 'cursor-not-allowed text-gray-400'
                                    : 'hover:bg-gray-100 cursor-pointer'
                                }`}
                                onClick={() => {
                                  if (isBorrowPlayer) return; // prevent toggle for trading player
                                  setSwapPlayerIds((prev) =>
                                    prev.includes(p.player_id)
                                      ? prev.filter((id) => id !== p.player_id)
                                      : [...prev, p.player_id]
                                  );
                                }}
                              >
                                <input
                                  type="checkbox"
                                  checked={swapPlayerIds.includes(p.player_id)}
                                  disabled={isBorrowPlayer}
                                  onChange={() => {}}
                                  className="form-checkbox text-blue-600 mr-2"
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
          
          {/* Start Date Field */}
          <div>
            <label htmlFor="startDate" className="block mb-1 text-left font-medium w-full">
              Start Date
            </label>
            <div className="flex justify-start w-full">
              <div className="relative w-full">
                <DatePicker
                  id="startDate"
                  selected={startDate}
                  onChange={(date: Date | null) => setStartDate(date)}
                  placeholderText="Select borrow start date"
                  className="w-full p-2 border rounded pr-10"
                  dateFormat="P" // localized format
                  locale={app_locale}
                  isClearable
                />
              </div>
            </div>
          </div>

          {/* Start Date Field */}
          <div>
            <label htmlFor="endDate" className="block mb-1 text-left font-medium w-full">
              End Date
            </label>
            <div className="flex justify-start w-full">
              <div className="relative w-full">
                <DatePicker
                  id="endDate"
                  selected={endDate}
                  onChange={(date: Date | null) => setEndDate(date)}
                  placeholderText="Select borrow end date"
                  className="w-full p-2 border rounded pr-10"
                  dateFormat="P" // localized format
                  locale={app_locale}
                  isClearable
                />
              </div>
            </div>
          </div>

          {/* Expiry Date Field */}
          <div>
            <label htmlFor="expiryDate" className="block mb-1 text-left font-medium w-full">
              Offer Expiry Datetime
            </label>
            <div className="flex justify-start w-full">
              <div className="relative w-full">
                <DatePicker
                  id="setExpiryDate"
                  selected={expiryDate}
                  onChange={(date: Date | null) => setExpiryDate(date)}
                  placeholderText="Select offer expiry date"
                  className="w-full p-2 border rounded pr-10"
                  dateFormat="MM/dd/yyyy HH:mm"
                  locale={app_locale}
                  isClearable
                />
              </div>
          </div>
          </div>
        </div>
        {/* on submit, make APi call /api/user/sendtrade to send order request with following info
          user_id,
          team_id,
          player_key,
          borrow_player_list,
          swap_player_list,
          offer_type,
          offerAmount, 
          start_date,
          end_date,
          expiryDate
        */}
        <button
          onClick={() => {
            const payload = {
              league_key: league_key,
              owner_id: player.owner_id,
              team_id: player.fsr_team_id,
              player_key: player.player_key, 
              borrow_player_list: borrowPlayerIds,
              player_list: swapPlayerIds,
              order_type: ( offerType === 'cash'? order_type.player_vs_cash : order_type.player_vs_player),
              offer_type: offerType,
              offerAmount,
              start_date: startDate, //? new Date(startDate).toLocaleDateString(app_locale) : null,
              end_date: endDate, // ? new Date(endDate).toLocaleDateString(app_locale) : null,
              expiryDate : expiryDate // ? new Date(expiryDate).toLocaleDateString(app_locale) : null,
            };

            handleSubmit(payload);
          }}
          className="mt-6 w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700"
        >
          Submit
        </button>

      </div>
    </div>
  );
};

export default BorrowOfferDialog;

