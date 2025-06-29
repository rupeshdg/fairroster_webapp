import React, { createContext, useContext, useEffect, useState } from 'react';
import { getApiBaseURL, getApiHeader } from '../Utils/helper';
import { AppConfig } from './AppConfigCache';
import { getCachedAppConfig, setCachedAppConfig } from './AppConfigCache';

const ConfigContext = createContext<AppConfig[] | null>(null);

export const ConfigProvider = ({ children }: { children: React.ReactNode }) => {
  
const [config, setAppConfig] = useState<AppConfig[] | null>();

  useEffect(() => {

    const loadAppConfig = async () => {
      if (getCachedAppConfig()) {
        return;
      }
      
      const apiHeader = getApiHeader();
      try {
        if (!apiHeader.token) {
          throw new Error("Missing JWT token");
        }    
        const res = await fetch(`${getApiBaseURL()}/auth/user/appconfig?token=${apiHeader.token}`, {
          headers: apiHeader.header,
        });

        if (!res.ok) throw new Error('Failed to load league config');
        const result = await res.json();
        console.log("setAppConfig.result.app_config.config : ",result.app_config.config)
        setCachedAppConfig(result.app_config.config);
        setAppConfig(result.app_config.config);

      } catch (err) {
        console.error('Config load failed:', err);
      }
    };

    if (!config) loadAppConfig();
  }, [config]);

  return (
    <ConfigContext.Provider value={config}>
      {children}
    </ConfigContext.Provider>
  );
};

export const useAppConfig = () => {
  const context = useContext(ConfigContext);
  // DON'T throw on null — just return null to handle bootstrap case
  //if (!context) throw new Error('useAppConfig must be used within ConfigProvider');
  return context;
};
