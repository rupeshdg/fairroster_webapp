import React from 'react';
import { useAuth } from '../hooks/useAuth';

const Score = () => {
  const { user, logout } = useAuth();

  if (!user) return <div>Loading...</div>;

  return (
    <div className="p-6">
      <div className="flex justify-center items-center">
        <h2 className="text-2xl">This page is comming soon....</h2>
      </div>
      {/*<pre className="mt-4 bg-gray-100 p-4 rounded">{JSON.stringify(user, null, 2)}</pre>*/}
    </div>
  );
};

export default Score;
