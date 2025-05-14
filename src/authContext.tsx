import React, { createContext, useContext, useState, useEffect } from 'react';
import { jwtDecode } from 'jwt-decode';

interface DecodedJWT {
  access_token: string;
  exp: number;
  // add more fields as needed
}

interface AuthContextType {
  user: DecodedJWT | null;
  setUser: React.Dispatch<React.SetStateAction<DecodedJWT | null>>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<DecodedJWT | null>(null);

  useEffect(() => {
    const token = localStorage.getItem('app_jwt');
    if (token) {
      try {
        const decoded: DecodedJWT = jwtDecode(token);
        if (decoded.exp > Date.now() / 1000) {
          setUser(decoded);
        } else {
          localStorage.removeItem('app_jwt');
        }
      } catch (err) {
        console.error('Invalid token');
        localStorage.removeItem('app_jwt');
      }
    }
  }, []);

  return (
    <AuthContext.Provider value={{ user, setUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
