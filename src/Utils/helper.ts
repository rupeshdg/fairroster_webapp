import { jwtDecode } from 'jwt-decode';

export function getApiBaseURL() {
  //demo env  
  //let sUrl = "https://api.example.com";
  let sUrl = "https://api.example.com";
  
  //dev env
  //let sUrl = "https://api.example.com";
  return sUrl;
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
