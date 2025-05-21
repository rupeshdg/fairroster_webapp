import { jwtDecode } from 'jwt-decode';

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

export function getApiBaseURL() {
  //demo env  
  let sUrl = "https://api.example.com";
  //dev env
  //let sUrl = "https://api.example.com";
  return sUrl;
}
