import { jwtDecode } from 'jwt-decode';

/**
 * Base URL of the backend API, read from the VITE_API_BASE_URL environment
 * variable (see .env.example). Set it in .env.local for development, or in
 * your build environment for production.
 */
export function getApiBaseURL(): string {
  const url = import.meta.env.VITE_API_BASE_URL;
  if (!url) {
    console.error('VITE_API_BASE_URL is not set. Copy .env.example to .env.local and set it.');
    return '';
  }
  return url.replace(/\/+$/, '');
}

export function getApiHeader() {
  const jwtToken = localStorage.getItem('app_jwt');
  if (!jwtToken) throw new Error("Missing JWT token");
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return  {
    header : {
    'Content-Type': 'application/json', // If sending JSON data
    'Authorization': `Bearer ${jwtToken}`, // If using authentication
    'X-Time-Zone': tz,  // send in header
    },
    token: `${jwtToken}`
  }
}

export function parseDuration(duration: string): number {
  const [amountStr, unit] = duration.trim().toLowerCase().split(/\s+/);
  const amount = parseInt(amountStr, 10);

  if (isNaN(amount)) return 0;

  switch (unit) {
    case 'min':
    case 'mins':
    case 'minute':
    case 'minutes':
      return amount * 60 * 1000;
    case 'hour':
    case 'hours':
      return amount * 60 * 60 * 1000;
    case 'day':
    case 'days':
      return amount * 24 * 60 * 60 * 1000;
    default:
      return 0;
  }
}
