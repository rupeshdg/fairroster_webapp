import { useState,useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DatePicker from 'react-datepicker';
import { getConfig } from '../../Utils/config'
import { getApiBaseURL, getApiHeader, parseDuration } from '../../Utils/helper';
import { useAppConfig } from '../../context/ConfigProvider';
import 'react-datepicker/dist/react-datepicker.css';

interface OfferPlayerDialogProps {
  onClose: () => void;
  order: any; // You can define a proper Player type/interface here
  onBidSubmit?: () => void;  // ? to make optional
}

const OfferPlayerDialog: React.FC<OfferPlayerDialogProps> = ({ onClose, order, onBidSubmit }) => {
  const [bidPrice, setBidPrice] = useState('');
  const [expiryDate, setExpiryDate] = useState<Date | null>(null);
  const { order_type, app_locale } = getConfig();
  const navigate = useNavigate();
  const appConfig = useAppConfig();

  useEffect(() => {
    if (order) {
      console.log('Order info received in dialog:', order);
      // optionally pre-fill form values using order info
    }
  }, [order]);

 // ✅ Auto-set expiry date on mount
  useEffect(() => {
    if (!expiryDate) {
      const newExpiry = new Date();

      let l_appConfig: any = {};
      if (Array.isArray(appConfig) && appConfig.length > 0) {
        l_appConfig = appConfig[0];
      }
      else {
        l_appConfig = appConfig;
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
  }, [expiryDate]);

  const handleSubmit = async (payload: any) => {
    console.log("handleSubmit.trade.payload :",payload);
   
    const apiHeader = getApiHeader();
    try {
        const res = await fetch(`${getApiBaseURL()}/auth/user/postbid?token=${apiHeader.token}`, {
          
        method: 'POST',
        headers: apiHeader.header,
        body: JSON.stringify(payload),
      });
  
      if (!res.ok) throw new Error(`Trade request failed: ${res.status}`);
      const result = await res.json();
      console.log('Trade submitted:', result);
  
      //Trigger refetch on bidlist
      if (onBidSubmit) {
        onBidSubmit(); // ✅ Safe call
      }
      onClose(); // Close dialog/modal if needed
      //navigate('/market'); // ✅ Navigate to market page

    } catch (err) {
      console.error('Error submitting trade:', err);
      alert('Failed to submit trade offer. Please try again.');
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

        <h2 className="text-lg font-semibold mb-6 text-center">Trade Offer</h2>

        <div className="space-y-6">
          {/* Ask Price Field */}
          <div>
            <label htmlFor="bidPrice" className="block mb-1 text-left font-medium w-full">
              Bid Price
            </label>
            <div className="flex justify-start items-center w-full relative">
              <span className="absolute left-2 text-gray-500">$</span>
              <input
                id="bidPrice"
                type="number"
                value={bidPrice}
                onChange={(e) => setBidPrice(e.target.value)}
                placeholder="Enter your ask price"
                className="border pl-6 pr-2 py-1 w-3/4 rounded"
              />
            </div>
          </div>

          {/* Expiry Date Field 
          <div>
            <label htmlFor="expiryDate" className="block mb-1 text-left font-medium w-full">
              Offer Expiry Date
            </label>
            <div className="flex justify-start w-full">
                <div className="relative w-full">
                  <DatePicker
                    id="setExpiryDate"
                    selected={expiryDate}
                    onChange={(date: Date | null) => setExpiryDate(date)}
                    placeholderText="Select offer expiry date"
                    className="w-full p-2 border rounded pr-10"
                    dateFormat="P" // localized format
                    locale={app_locale}
                    isClearable
                  />
                </div>
            </div>            
          </div>
          */}
        </div>
        {/* on submit send order request with following info
          user_id,
          team_id,
          player_key,
          offer_type,
          askPrice,           
          expiryDate
        */}
        <button
          onClick={() => {
            const payload = {
              owner_id: player.owner_id,
              team_id: player.fsr_team_id,
              player_key: player.player_key,
              order_type: order_type.outright,
              askPrice,              
              expiryDate : expiryDate // ? new Date(expiryDate).toLocaleDateString(app_locale) : null,
            };
            handleSubmit(payload);
          }}
          className="mt-6 w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700"
        >
          Submit Bid
        </button>
      </div>
    </div>
  );
};

export default OfferPlayerDialog;
