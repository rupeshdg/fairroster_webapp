import React from 'react';
import { Outlet, NavLink } from 'react-router-dom';
import { isMobile } from 'react-device-detect';
import ESCLogo256 from '../../assets/ESC_Logo_512.png'

const Layout = () => {
  const containerClass = isMobile ? 'w-full max-w-full px-2' : 'w-[60%] mx-auto';

  return (
    <div className="h-screen flex flex-col overflow-x-hidden">
      {/* Sticky Header */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-white border-b shadow-sm">
        <div className="w-full max-w-full">
        <div className={`${containerClass} py-3 flex justify-center items-center gap-2 sm:gap-4`}>
            <img 
              src={ESCLogo256}
              alt="Educational Sports Community"
              className="h-8 w-8 sm:h-10 sm:w-10 object-contain"
            />
            <span className="text-base sm:text-xl font-semibold text-purple-700">
              Welcome to Fantasy Sports Trading
            </span>
          </div>
        </div>
      </header>

      {/* Scrollable Main */}
      <main className="flex-1 overflow-y-auto pt-[64px] pb-[64px] w-full max-w-full">
        <div className={`${containerClass}`}>
          <Outlet />
        </div>
      </main>

      {/* Sticky Footer */}
      <footer className="fixed bottom-0 left-0 right-0 z-50 bg-gray-100 border-t">
        <div className="w-full max-w-full">
          <div className={`flex justify-around text-sm py-3 ${containerClass}`}>
            <NavLink to="/home" className={({ isActive }) => isActive ? "text-blue-600" : "text-gray-700"}>
              Home
            </NavLink>
            <NavLink to="/roster" className={({ isActive }) => isActive ? "text-blue-600" : "text-gray-700"}>
              Roster
            </NavLink>
            <NavLink to="/repomarket" className={({ isActive }) => isActive ? "text-blue-600" : "text-gray-700"}>
              Borrow/Lend
            </NavLink>
            <NavLink to="/otrmarket" className={({ isActive }) => isActive ? "text-blue-600" : "text-gray-700"}>
              Trade
            </NavLink>
            <NavLink to="/trades" className={({ isActive }) => isActive ? "text-blue-600" : "text-gray-700"}>
              History
            </NavLink>            
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Layout;
