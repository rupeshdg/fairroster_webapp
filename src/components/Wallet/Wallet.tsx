import { useEffect, useState } from 'react';
import { fetchData } from '../../Utils/fetchData';
import { getAppConfig } from '../../Utils/storage';

interface WalletInfo {
    balance: number;
    currency: string;
}
interface WalletTxn {
    txntype: string;
    amount: number;
    currency: string;
    description: string;
}

    
export default function Wallet() {
    const [balance, setBalance] = useState(0);
    const [amount, setAmount] = useState('');
    const [wallet, setWallet] = useState<WalletInfo | null>(null);
    const [transactions, setTransactions] = useState<WalletTxn[] | null>(null);

    const appConfig = getAppConfig();  

    //console.log("Refreshing cache..calling fetchRoster.")
    useEffect(() => {

        if (!appConfig?.game_name || !appConfig?.league_key || !appConfig?.season) {
            console.warn('App config incomplete, skipping wallet fetch.');
        return;
        }

        const params = {
            game_name: appConfig.game_name.toString(),
            league_key: appConfig.league_key.toString(),
            season: appConfig.season.toString(),
        };

        const loadWalletData = async () => {
        try {
            const walletData = await fetchData<WalletInfo>('api/wallet', { query: params });
            const walletTxnData = await fetchData<WalletTxn[]>('api/wallet/transactions', { query: params });

            setWallet(walletData);
            setTransactions(walletTxnData);
        } catch (err) {
            console.error('Error loading wallet data:', err);
        }
        };

        loadWalletData();
    }, [appConfig]);
  
    const handleAddFunds = async () => {
        const params = {
            game_name: appConfig.game_name.toString(),
            league_key: appConfig.league_key.toString(),
            season: appConfig.season.toString(),
        };
        const walletData = await fetchData<WalletInfo>('api/wallet/add' ,
            {
                query: params,
                amount: parseFloat(amount)
            });
    
        window.location.reload();
    };

    const handleWithdraw = async () => {
         const params = {
            game_name: appConfig.game_name.toString(),
            league_key: appConfig.league_key.toString(),
            season: appConfig.season.toString(),
        };
        const walletData = await fetchData<WalletInfo>('api/wallet/withdraw' ,
            {
                query: params,
                amount: parseFloat(amount)
            });
        window.location.reload();
    };

    return (
        <div className="max-w-xl mx-auto mt-10 p-6 bg-white rounded-xl shadow">
        <h2 className="text-xl font-bold mb-4">Your Wallet</h2>
        <div className="text-2xl mb-4">Balance: ₹{balance.toFixed(2)}</div>

        <div className="flex gap-2 mb-4">
            <input
                type="number"
                placeholder="Enter amount"
                className="border px-3 py-2 rounded w-full"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
            />
            <button className="bg-green-500 text-white px-4 rounded" onClick={handleAddFunds}>Add</button>
            <button className="bg-red-500 text-white px-4 rounded" onClick={handleWithdraw}>Withdraw</button>
        </div>

        <h3 className="text-lg font-semibold mt-6 mb-2">Transaction History</h3>
        <ul className="divide-y">
            {transactions.map(tx => (
            <li key={tx.id} className="py-2 flex justify-between text-sm">
                <span>{tx.type === 'credit' ? '🔼' : '🔽'} ₹{tx.amount}</span>
                <span>{new Date(tx.created_at).toLocaleString()}</span>
            </li>
            ))}
        </ul>
        </div>
    );
    }
