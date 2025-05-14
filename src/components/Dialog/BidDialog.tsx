import { useState,useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DatePicker from 'react-datepicker';
import { getConfig } from '../../Utils/config'
import { getApiBaseURL, getApiHeader } from '../../Utils/helper';
import 'react-datepicker/dist/react-datepicker.css';

interface BidDialogProps {
  onClose: () => void;
  order: any; // You can define a proper Player type/interface here
}

const BidDialog: React.FC<BidDialogProps> = ({ onClose, order }) => {
  const [bidPrice, setBidPrice] = useState('');
  const [expiryDate, setExpiryDate] = useState<Date | null>(null);
  const { order_on_market, order_type, app_locale } = getConfig();
  const navigate = useNavigate();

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
    newExpiry.setDate(newExpiry.getDate() + order_on_market);
    setExpiryDate(newExpiry);
  }
  }, [expiryDate]);

  const handleSubmit = async (payload: any) => {
    console.log("handleSubmit.trade.payload :",payload);
   
    const apiHeader = getApiHeader();
    try {
        const res = await fetch(`${getApiBaseURL()}/auth/user/postcashbid?token=${apiHeader.token}`, {
          
        method: 'POST',
        headers: apiHeader.header,
        body: JSON.stringify(payload),
      });
  
      if (!res.ok) throw new Error(`Trade request failed: ${res.status}`);
      const result = await res.json();
      console.log('Trade submitted:', result);
  
      onClose(); // Close dialog/modal if needed
      navigate('/roster'); // ✅ Navigate to roster page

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
          <div className="mt-1 flex justify-start gap-8 sm:gap-8 text-m m:text-m text-gray-700">
            <span className="text-gray-900">Ask Price : {order.ask_price}</span>
            <span className="text-gray-900">Offer Expiry : {order.order_expiry}</span>
          </div>
          <div className="mt-0 flex justify-start gap-8 sm:gap-8 text-m m:text-m text-gray-700">
            <span className="text-gray-900">Bid Count : {order?.bid_count ? order?.bid_count: 0}</span>
            <span className="text-gray-900">Best Bid : {order?.best_bid ? order.best_bid : '--'}</span>
          </div>
          <div>
            <label htmlFor="bidPrice" className="block mb-4 text-left font-medium w-full">
              Bid Price
            </label>
            <div className="flex justify-start items-center w-full relative">
              <span className="absolute left-2 text-gray-500">$</span>
              <input
                id="bidPrice"
                type="number"
                value={bidPrice}
                onChange={(e) => setBidPrice(e.target.value)}
                placeholder="Enter your bid"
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
