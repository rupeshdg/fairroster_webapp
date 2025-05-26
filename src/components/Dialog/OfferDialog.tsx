import { useState,useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DatePicker from 'react-datepicker';
import { getConfig } from '../../Utils/config';
import { getApiBaseURL, getApiHeader, parseDuration } from '../../Utils/helper';
import { useAppConfig } from '../../context/ConfigProvider';
import 'react-datepicker/dist/react-datepicker.css';

interface OfferDialogProps {
  onClose: () => void;
  player: any; // You can define a proper Player type/interface here
}

const OfferDialog: React.FC<OfferDialogProps> = ({ onClose, player }) => {
  const [askPrice, setAskPrice] = useState('');
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [expiryDate, setExpiryDate] = useState<Date | null>(null);
  const {app_locale, order_type } = getConfig();
  const navigate = useNavigate();
  const appConfig = useAppConfig();
  
  useEffect(() => {
    if (player) {
      console.log('Player received in dialog:', player);
      // optionally pre-fill form values using player info
    }
  }, [player]);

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
  
  const handleSubmit = async (payload: any) => {

    console.log("handleSubmit.repo.payload :",payload);

    const apiHeader = getApiHeader();
    try {
        const res = await fetch(`${getApiBaseURL()}/auth/user/postrepo?token=${apiHeader.token}`, {
          
        method: 'POST',
        headers: apiHeader.header,
        body: JSON.stringify(payload),
      });
  
      if (!res.ok) throw new Error(`Trade request failed: ${res.status}`);
      const result = await res.json();
      console.log('Repo Trade submitted:', result);
  
      onClose(); // Close dialog/modal if needed
      navigate('/market'); // ✅ Navigate to market page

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

        <h2 className="text-lg font-semibold mb-6 text-center">Trade Offer</h2>

        <div className="space-y-6">
          {/* Ask Price Field */}
          <div>
            <label htmlFor="askPrice" className="block mb-1 text-left font-medium w-full">
              Ask Price
            </label>
              <div className="flex justify-start items-center w-full relative">
                <span className="absolute left-2 text-gray-500">$</span>
                <input
                  id="askPrice"
                  type="number"
                  value={askPrice}
                  onChange={(e) => setAskPrice(e.target.value)}
                  placeholder="Enter your ask price"
                  className="border pl-6 pr-2 py-1 w-3/4 rounded"
                />
              </div>
          </div>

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
                  placeholderText="Select term start date"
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
                  placeholderText="Select term end date"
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
          offer_type,
          askPrice, 
          start_date,
          end_date,
          expiryDate
        */}
        <button
          onClick={() => {
            const payload = {
              owner_id: player.owner_id,
              team_id: player.fsr_team_id,
              player_key: player.player_key,
              order_type: order_type.player_vs_cash,
              askPrice,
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

export default OfferDialog;

