import React, { createContext, useContext, useState, useEffect } from 'react';
import api, { saveToken, getToken } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setLoading(false);
      return;
    }

    api
      .get('/auth/me')
      .then((res) => setUser(res.data))
      .catch(() => {
        saveToken(null);
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const loginWithPassword = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    saveToken(res.data.token);
    setUser(res.data.user);
    return res.data.user;
  };

  const loginWithOtp = async (email, otp) => {
    const res = await api.post('/auth/verify-otp', { email, otp });
    saveToken(res.data.token);
    setUser(res.data.user);
    return res.data.user;
  };

  const registerWithOtp = async (payload) => {
    const res = await api.post('/auth/register', payload);
    saveToken(res.data.token);
    setUser(res.data.user);
    return res.data.user;
  };

  const logout = () => {
    saveToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, loginWithPassword, loginWithOtp, registerWithOtp, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
