/**
 * Auth Context - Manages user authentication and role state
 */

import { ENDPOINTS } from '@/lib/constants';
import { getAuth, onAuthStateChanged } from 'firebase/auth';
import { createContext, useContext, useEffect, useState } from 'react';

const AuthContext = createContext({
  user: null,
  userRole: null,
  userId: null,
  loading: true,
  refreshUser: () => {},
});

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [userId, setUserId] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchUserProfile = async (firebaseUser) => {
    try {
      const token = await firebaseUser.getIdToken();
      const response = await fetch(ENDPOINTS.AUTH.ME, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success && data.data) {
          setUserRole(data.data.role);
          setUserId(data.data._id);
          return data.data;
        }
      }
      
      // Fallback to default role if backend call fails
      console.warn('Failed to fetch user profile, using default role');
      setUserRole('user');
      return null;
    } catch (error) {
      console.error('Error fetching user profile:', error);
      setUserRole('user');
      return null;
    }
  };

  const refreshUser = async () => {
    const auth = getAuth();
    const firebaseUser = auth.currentUser;
    
    if (firebaseUser) {
      await fetchUserProfile(firebaseUser);
    }
  };

  useEffect(() => {
    const auth = getAuth();
    
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setLoading(true);
      
      if (firebaseUser) {
        setUser(firebaseUser);
        await fetchUserProfile(firebaseUser);
      } else {
        setUser(null);
        setUserRole(null);
        setUserId(null);
      }
      
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const value = {
    user,
    userRole,
    userId,
    loading,
    refreshUser,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
