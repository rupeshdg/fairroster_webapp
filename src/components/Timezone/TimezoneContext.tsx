import { createContext, useContext, useState, useEffect } from 'react';

const TimezoneContext = createContext<string>('UTC');

export const TimezoneProvider = ({ children }: { children: React.ReactNode }) => {
  const [timezone, setTimezone] = useState('UTC');

  useEffect(() => {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    setTimezone(tz);
  }, []);

  return (
    <TimezoneContext.Provider value={timezone}>
      {children}
    </TimezoneContext.Provider>
  );
};

export const useTimezone = () => useContext(TimezoneContext);