import { getApiHeader,getApiBaseURL } from '../Utils/helper';

export const fetchRoster = async () => {

    const apiHeader = getApiHeader();
      
    if (!apiHeader.token) {
      throw new Error("Missing JWT token");
    }
    
    //console.log("Refreshing cache..calling fetchRoster.")
    
    const res = await fetch(`${getApiBaseURL()}/auth/user/roster?token=${apiHeader.token}`, {
      headers: apiHeader.header,
    });

    if (!res.ok) throw new Error(`Failed to fetch roster: ${res.status}`);

    const results = await res.json();
    console.log("Refreshing roster cache..with.",results)
    return results.roster_data;
  };
  