import { Navigate } from 'react-router-dom';

const AdminProtectedRoute = ({ children }) => {
  // Check localStorage directly - simple and synchronous
  const token = localStorage.getItem('admin_token');

  if (!token) {
    return <Navigate to="/admin/login" replace />;
  }

  return children;
};

export default AdminProtectedRoute;
