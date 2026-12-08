import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function ProtectedRoute({ children, requiredRole, allowedRoles }) {
  const { token, role } = useAuth();

  if (!token) {
    return <Navigate to="/" replace />;
  }

  const permitted = allowedRoles || (requiredRole ? [requiredRole] : null);
  if (permitted && !permitted.includes(role)) {
    if (role === 'agent') return <Navigate to="/agent" replace />;
    if (role === 'admin') return <Navigate to="/admin" replace />;
    return <Navigate to="/my-parcels" replace />;
  }

  return children;
}
