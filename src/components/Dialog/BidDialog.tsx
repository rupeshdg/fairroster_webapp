import { useState,useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DatePicker from 'react-datepicker';
import { getConfig } from '../../Utils/config'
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
  const { order_type, app_locale } = getConfig();
  const navigate = useNavigate();
  const appConfig = useAppConfig();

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
        const res = await fetch(`${getApiBaseURL()}/auth/user/postcashbid?token=${apiHeader.token}`, {
          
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
          <div className={`mt-4 mb-2 grid ${
                order.order_type !== order_type.outright ? 'grid-cols-4' : 'grid-cols-3'
              } gap-y-1 text-xs xs:text-xs text-gray-700 text-center`}>
          <div>
            <div className="font-bold text-gray-600">Ask Price </div>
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
            <div className="text-gray-600">{order?.order_expiry ? (() => {
                    try {
                      // Strip timezone if present (e.g., "EDT")
                      const [dateTimePart] = order.order_expiry.split(/ [A-Z]{3,4}$/);
                      const [datePart, timePart] = dateTimePart.split(' ');
                      const [month, day, year] = datePart.split('-');

                      // Build ISO string: YYYY-MM-DDTHH:mm
                      const isoString = `${year}-${month}-${day}T${timePart}`;
                      const parsedDate = new Date(isoString);

                      if (isNaN(parsedDate.getTime())) {
                        return 'Invalid Date';
                      }

                      return parsedDate.toLocaleString(app_locale, {
                        month: '2-digit',
                        day: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                        hour12: false,
                      }).replace(',', '-').replace(' ', '');
                    } catch (err) {
                      return 'Invalid Date';
                    }
                  })() : null}</div>
          </div>
        </div>
          <div>
            <label htmlFor="bidPrice" className="block px-4 mb-4 text-left font-medium w-full">
              Bid Price
            </label>
            <div className="flex px-4 justify-start items-center w-full relative">
              <span className="absolute px-4 left-2 text-gray-500">$</span>
              <input
                id="bidPrice"
                type="number"
                value={bidPrice}
                onChange={(e) => setBidPrice(e.target.value)}
                placeholder="Enter your bid"
                className="border pl-6 pr-2 py-1 w-3/4 rounded"
                disabled={new Date() > new Date(order.order_expiry)} // ✅ disable if expired
              />
            </div>

            {new Date() > new Date(order.order_expiry) && (
              <div className="px-4 mt-2 text-sm text-red-600 font-medium">
                Offer expired. Not accepting bids
              </div>
            )}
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
        <div className="flex justify-center mt-6">
          <button
            onClick={() => {
              const payload = {
                order_id: order.order_id,
                player_id: order.player_info.player_id,
                player_fsrteam_id: order.player_fsrteam_id,
                order_type: order.order_type,
                bidPrice
              };
              handleSubmit(payload);
            }}
            className="mt-4 w-1/2 bg-blue-600 text-white py-2 rounded hover:bg-blue-700"
          >
            Submit
          </button>
        </div>
      </div>
    </div>
  );
};

export default BidDialog;
