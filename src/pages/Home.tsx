import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { UserCircle } from 'lucide-react';
import { useAuth } from '../authContext';
import { jwtDecode } from 'jwt-decode';
import { getApiHeader, getApiBaseURL } from '../Utils/helper';

interface Player {
  player_id: string;
  player_key: string;
  name: string;
  player_team: string;
  position: string;
  player_profile_url: string;
  headshots: string;
  points: string ;
}

interface TeamData {
  team_key: string;
  team_name: string;
  manager: string;
  player_list: Player[];
}

interface LeagueData {
  league_data: {
    league_key: string;
    league_id: string;
    league_name: string;
    num_team: number;
    game_code: string;
    season: string;
    url: string;
    game_settings: {}
  };
  team_data: TeamData[];
}

const HomeScreen = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, setUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [expandedTeam, setExpandedTeam] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const toggleTeam = (teamKey: string) => {
    setExpandedTeam(prev => (prev === teamKey ? null : teamKey));
  };

  const fetchHome = async () => {
    const apiHeader = getApiHeader();
      
    if (!apiHeader.token) {
      throw new Error("Missing JWT token");
    }

    console.log("Refreshing cache..calling fetchHome.")

    const res = await fetch(`${getApiBaseURL()}/auth/user/home?token=${apiHeader.token}`, {
      headers: apiHeader.header,
    });

    if (!res.ok) throw new Error(`Failed to fetch home: ${res.status}`);

    const results = await res.json();
    console.log("Refreshing cache..with.",results)
    return results.league_info;
  };

  const {
    data,
    isLoading,
    isError,
    refetch
  } = useQuery({
    queryKey: ['home'],
    queryFn: fetchHome,
    cacheTime: 30 * 60 * 1000,
    staleTime: Infinity,
    enabled: !!user
  });

  useEffect(() => {
    if (!data) return;

    const currentYear = new Date().getFullYear().toString();
    const seasonYear = data.league_data.season;

    const refreshMs = seasonYear === currentYear
      ? 5 * 60 * 1000   // refresh every 5 minutes
      : 7 * 24 * 60 * 60 * 1000; // every 7 days

    const timer = setTimeout(() => {
      console.log("Stale cache..refreshing ..calling refetch")
      refetch();
      
    }, refreshMs);

    return () => clearTimeout(timer);
  }, [data]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const token = params.get('token');

    const handleToken = () => {
      if (token) {
        try {
          const decoded: any = jwtDecode(token);
          localStorage.setItem('app_jwt', token);
          setUser(decoded);
          navigate('/home', { replace: true });
        } catch (err) {
          console.error('Invalid token in URL:', err);
          navigate('/', { replace: true });
        }
      } else {
        const savedToken = localStorage.getItem('app_jwt');
        if (savedToken) {
          try {
            const decoded: any = jwtDecode(savedToken);
            setUser(decoded);
          } catch (err) {
            console.error('Invalid saved token:', err);
            localStorage.removeItem('app_jwt');
            navigate('/', { replace: true });
          }
        } else {
          navigate('/', { replace: true });
        }
      }
      setLoading(false);
    };

    handleToken();
  }, [location.search, setUser, navigate]);

  if (loading || isLoading || !data) {
    return <div className="p-4 text-center text-gray-500">Loading home...</div>;
  }

  const league = data.league_data;
  const team = data.team_data;
  const player_order = league.game_settings?.player_order || null;
  //console.log("league :",league);

  return (
    <div className="max-w-full px-4 py-2">
      {/* Flex container: center title, icon on right */}
      <div className="flex items-center justify-between">
        <div className="w-6" /> {/* Left spacer same size as icon */}

        <h1 className="flex-1 text-2xl font-bold text-center text-blue-500">
          {league.league_name}
        </h1>

        <UserCircle
          className="w-6 h-6 text-gray-600 hover:text-blue-600 cursor-pointer"
          onClick={() => navigate('/account')}
        />
      </div>

      {/* League Info below */}
      <div className="mt-2 flex justify-center gap-8 sm:gap-8 text-xs sm:text-sm text-gray-700">
        <span className="bg-blue-100 px-2 py-1 rounded">
          Game : {league.game_code.toUpperCase()}
        </span>
        <span className="bg-blue-100 px-2 py-1 rounded">
          Season : {league.season}
        </span>
      </div>

      <div className="mt-2 text-left text-gray-700 font-small mb-4">
        Number of Teams : {league.num_team}
      </div>
      {team.map((team) => (
        <div
          key={team.team_key}
          className="mb-3  overflow-hidden shadow-sm"
        >
          <div
            className="flex justify-between items-center px-0 py-0 cursor-pointer hover:bg-gray-50"
            onClick={() => toggleTeam(team.team_key)}
          >
            <span className="text-blue-500 font-small hover:text-blue-800">
              {team.team_name}
            </span>
            <span className="text-blue-600 text-sm">
              {expandedTeam === team.team_key ? '▲' : '▼'}
            </span>
          </div>

          {expandedTeam === team.team_key && (
            <div className="px-0 py-0 overflow-x-auto">
              <table className="w-full table-fixed border text-sm">
                <thead className="bg-purple-100 text-left">
                  <tr>
                    <th className="p-1 border w-1/2">Name</th>
                    <th className="p-1 border w-1/4">Team</th>
                    <th className="p-1 border w-1/4">Position</th>
                    <th className="p-1 border w-1/4">Points</th>
                  </tr>
                </thead>
                <tbody>
                  {[...team.player_list]
                    .filter((p) => player_order.includes(p.position)) // optional: exclude unknown positions
                    .sort((a, b) => {
                      const posA = player_order.indexOf(a.position);
                      const posB = player_order.indexOf(b.position);

                      if (posA !== posB) return posA - posB;

                      // same position: sort by points descending
                      const pointsA = parseFloat(a.points || '0');
                      const pointsB = parseFloat(b.points || '0');
                      return pointsB - pointsA;
                    }).map((player) => (
                      <tr key={player.player_id} className="hover:bg-blue-100">
                      <td className="p-1 border truncate">{player.name}</td>
                      <td className="p-1 border">{player.player_team}</td>
                      <td className="p-1 border">{player.position}</td>
                      <td className="p-1 border">{player?.points}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

export default HomeScreen;
