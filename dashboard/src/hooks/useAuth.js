import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import useAuthStore from '../stores/authStore';
import * as authApi from '../api/auth';

const useAuth = () => {
  const navigate = useNavigate();
  const { token, user, restaurant, isAuthenticated, login, logout, setUser, setRestaurant } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const checkAuth = async () => {
      if (token && !user) {
        try {
          const data = await authApi.getMe();
          setUser(data.user);
          setRestaurant(data.restaurant);
        } catch (err) {
          console.error('Auth check failed:', err);
          logout();
          navigate('/login');
        }
      }
      setLoading(false);
    };

    checkAuth();
  }, [token, user, setUser, setRestaurant, logout, navigate]);

  const handleLogin = async (email, password) => {
    setLoading(true);
    setError(null);
    try {
      const data = await authApi.login(email, password);
      login(data.token, data.user, data.restaurant);
      navigate('/dashboard');
      return data;
    } catch (err) {
      const message = err.response?.data?.error || 'Login failed';
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (formData) => {
    setLoading(true);
    setError(null);
    try {
      const data = await authApi.register(formData);
      login(data.token, data.user, data.restaurant);
      navigate('/dashboard');
      return data;
    } catch (err) {
      const message = err.response?.data?.error || 'Registration failed';
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return {
    user,
    restaurant,
    isAuthenticated,
    loading,
    error,
    login: handleLogin,
    register: handleRegister,
    logout: handleLogout,
  };
};

export default useAuth;
