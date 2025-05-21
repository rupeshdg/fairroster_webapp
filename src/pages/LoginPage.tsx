import { getApiBaseURL, getApiHeader } from '../Utils/helper';

const LoginPage = () => {
  const handleLogin = () => {
    //window.location.href = 'https://api.example.com/auth/login';
    window.location.href = `${getApiBaseURL()}/auth/login`;
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-100">
  <div className="bg-white p-6 rounded-lg shadow-md w-full max-w-sm sm:max-w-md text-center">
    <h1 className="text-xl sm:text-2xl font-bold mb-2">Welcome to</h1>
    <h2 className="text-lg sm:text-xl font-semibold mb-4">Fantasy Sports Exchange</h2>
    <p className="text-gray-500 mb-6 text-sm sm:text-base">To Get Started,</p>
    <button 
      onClick={handleLogin}
      className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded w-full">
      Login with Yahoo!
    </button>
  </div>
</div>

  );
};

export default LoginPage;
