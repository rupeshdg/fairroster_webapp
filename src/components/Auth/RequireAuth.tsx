// components/RequireAuth.tsx
/*
Delay useAuth() Until Inside the <Router>
Here’s the clean fix:
Move your logic that needs useNavigate() into a component that's inside the Router — typically a ProtectedRoute or inside each Route element.
*/
import { useAuth } from '../../hooks/useAuth';
import { Navigate } from 'react-router-dom';

export default function RequireAuth({ children }: { children: JSX.Element }) {
  const { user } = useAuth();

  if (!user) return <Navigate to="/" />;
  return children;
}
