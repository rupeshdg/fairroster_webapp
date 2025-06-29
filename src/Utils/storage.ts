export const setAppConfig = (config) => {
  sessionStorage.setItem('selectedAppConfig', JSON.stringify(config));
};

export const getAppConfig = () => {
  const raw = sessionStorage.getItem('selectedAppConfig');
  try {
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
};
