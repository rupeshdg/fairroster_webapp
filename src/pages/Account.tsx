import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

const Account = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  if (!user) return <div>Loading...</div>;

  const handleLogout = () => {
    localStorage.removeItem('app_jwt');
    localStorage.removeItem('REACT_QUERY_OFFLINE_CACHE');
    // Clear other user-related info if needed
    navigate('/login'); // redirect to login
  };

  return (
    <div className="p-6">
      <div className="flex justify-center items-center">
        <h2 className="text-2xl">This page is coming soon....</h2>
      </div>
      <div className="flex justify-end items-center mt-4">
        <button
          onClick={handleLogout}
          className="bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600"
        >
          Logout
        </button>
      </div>
    </div>
  );
};


export default Account;
