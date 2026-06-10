import {
    createUserWithEmailAndPassword,
    onAuthStateChanged,
    signInWithEmailAndPassword,
    signOut,
} from "firebase/auth";
import { createContext, useContext, useEffect, useState } from "react";
import { auth } from "../firebase";
import { BASE_URL } from "../lib/constants";

const AuthContext = createContext({});

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null); 
  const [userToken, setUserToken] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [userId, setUserId] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch user profile from backend to get role
  const fetchUserProfile = async (token) => {
    try {
      const response = await fetch(`${BASE_URL}/api/auth/me`, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success && data.data) {
          setUserRole(data.data.role);
          setUserId(data.data._id);
          setUserProfile(data.data);
          return data.data;
        }
      }
      
      // Fallback to default role if backend call fails
      console.warn('Failed to fetch user profile, using default role');
      setUserRole('user');
      return null;
    } catch (err) {
      console.error('Error fetching user profile:', err);
      setUserRole('user');
      return null;
    }
  };

  const refreshUserProfile = async () => {
    if (currentUser && userToken) {
      await fetchUserProfile(userToken);
    }
  };

  const signup = async (email, password, name, adminCode = '') => {
    try {
      setError(null);
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        email,
        password,
      );
      const user = userCredential.user;
      const token = await user.getIdToken();

      const response = await fetch(`${BASE_URL}/api/auth/register`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          firebaseUid: user.uid,
          email: user.email,
          name: name,
          adminCode: adminCode, // Include admin code
        }),
      });

      const data = await response.json();
      
      // Fetch user profile to get the correct role
      await fetchUserProfile(token);
      
      // Show success message if user became admin
      if (data.user && data.user.role === 'admin') {
        console.log('🎉 Admin account created successfully!');
      }

      return user;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  const login = async (email, password) => {
    try {
      setError(null);
      const userCredential = await signInWithEmailAndPassword(
        auth,
        email,
        password,
      );
      return userCredential.user;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  const logout = async () => {
    try {
      setError(null);
      await signOut(auth);
      setUserToken(null);
      localStorage.removeItem("userToken");
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  const getToken = async () => {
    if (currentUser) {
      try {
        const token = await currentUser.getIdToken(true);
        setUserToken(token);
        localStorage.setItem("userToken", token);
        return token;
      } catch (err) {
        setError(err.message);
        return null;
      }
    }
    return null;
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (user) {
        const token = await user.getIdToken();
        setUserToken(token);
        localStorage.setItem("userToken", token);
        
        // Fetch user profile to get role
        await fetchUserProfile(token);
      } else {
        setUserToken(null);
        setUserRole(null);
        setUserId(null);
        setUserProfile(null);
        localStorage.removeItem("userToken");
      }
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const value = {
    currentUser,
    userToken,
    userRole,
    userId,
    userProfile,
    loading,
    error,
    signup,
    login,
    logout,
    getToken,
    refreshUserProfile,
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};
