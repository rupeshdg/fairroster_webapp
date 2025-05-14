// hooks/useAuth.ts
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { jwtDecode } from 'jwt-decode';

interface DecodedJWT {
  access_token: string;
  refresh_token: string;
  exp: number;
  [key: string]: any;
}

export function useAuth() {
  const [user, setUser] = useState<DecodedJWT | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem('app_jwt');

    if (!token) {
      navigate('/'); // or /login
      return;
    }

    try {
      const decoded = jwtDecode<DecodedJWT>(token);

      // Check for expiration
      const now = Date.now() / 1000;
      if (decoded.exp < now) {
        localStorage.removeItem('app_jwt');
        navigate('/');
        return;
      }

      setUser(decoded);
    } catch (e) {
      localStorage.removeItem('app_jwt');
      navigate('/');
    }
  }, [navigate]);

  const logout = () => {
    localStorage.removeItem('app_jwt');
    navigate('/');
  };

  return { user };
}
