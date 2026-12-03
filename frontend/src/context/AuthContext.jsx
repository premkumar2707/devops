import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('examnexus_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('examnexus_token');
    if (token && !user) {
      api
        .get('/auth/me')
        .then((res) => {
          setUser(res.data.user);
          localStorage.setItem('examnexus_user', JSON.stringify(res.data.user));
        })
        .catch(() => {
          localStorage.removeItem('examnexus_token');
          localStorage.removeItem('examnexus_user');
        });
    }
  }, [user]);

  const login = async (email, password) => {
    setLoading(true);
    try {
      const res = await api.post('/auth/login', { email, password });
      localStorage.setItem('examnexus_token', res.data.token);
      if (res.data.refreshToken) {
        localStorage.setItem('examnexus_refresh_token', res.data.refreshToken);
      }
      localStorage.setItem('examnexus_user', JSON.stringify(res.data.user));
      setUser(res.data.user);
      return res.data.user;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('examnexus_token');
    localStorage.removeItem('examnexus_refresh_token');
    localStorage.removeItem('examnexus_user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
