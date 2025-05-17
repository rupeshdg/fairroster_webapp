import {useEffect} from "react";
import { BrowserRouter as Router, Routes, Route,Navigate  } from 'react-router-dom';
import LoginPage from './pages/LoginPage';
import RequireAuth from './components/Auth/RequireAuth';
import Layout from './components/Layout/Layout';
//import { useAuth } from './authContext';
import { useAuth } from './hooks/useAuth';
import RosterScreen from "./pages/RosterScreen";
import HomeScreen from "./pages/Home";
import Market from "./pages/Market";
import RepoMarket from "./pages/RepoMarket";
import OutrightMarket from "./pages/OutrightMarket";
import Trades from "./pages/TradeBlotter";
import Account from "./pages/Account";
import PlayerProfileScreen from './pages/PlayerProfile';
import BidListScreen from './pages/BidList'
import TradeBlotterScreen from './pages/TradeBlotter'

function App() {
  
  //const { user } = useAuth();

  useEffect(() => {
    const hash = window.location.hash;
    if (hash.includes('token=')) {
      const token = new URLSearchParams(hash.replace('#', '?')).get('token');
      if (token) {
        localStorage.setItem('app_jwt', token);
        window.location.hash = ''; // clean URL
      }
    }
  }, []);

  const isLoggedIn = !!localStorage.getItem('app_jwt');

  return (
    <Router>
      <Routes>
        <Route element={<Layout />}>
          {/* Redirect root path based on login status */}
          <Route
            path="/"
            element={<Navigate to={isLoggedIn ? "/roster" : "/login"} replace />}
          />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/home" element={<HomeScreen />} />
          <Route path="/roster" element={<RosterScreen />} />         
          <Route path="/player/:player_id" element={<PlayerProfileScreen />} />
          <Route path="/bids/:order_id" element={<BidListScreen />} />
          <Route path="/repomarket" element={<RepoMarket />} />
          <Route path="/otrmarket" element={<OutrightMarket />} />
          <Route path="/tradeb" element={<TradeBlotterScreen />} />
          <Route path="/account" element={<Account />} />
          </Route>
        </Routes>
    </Router>
  );
}

export default App;
