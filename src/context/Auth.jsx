import { createContext, useContext, useReducer, useEffect } from "react";
import api from "../config/api";
import { trackLocation, deactivateOnUnload } from "../utils/location";

const AuthContext = createContext();

const authReducer = (state, action) => {
  switch (action.type) {
    case "SET_USER":
      return { ...state, user: action.payload.user, userData: action.payload.userData, loading: false };
    case "SET_USER_QUICK":
      return { ...state, user: action.payload.user, loading: false };
    case "SET_USER_DATA":
      return { ...state, userData: action.payload.userData };
    case "LOGOUT":
      return { ...state, user: null, userData: null, loading: false };
    default: return state;
  }
};

export const AuthProvider = ({ children }) => {
  const [state, dispatch] = useReducer(authReducer, { user: null, userData: null, loading: true });

  useEffect(() => {
    const token = api.getToken();
    if (!token) {
      dispatch({ type: "LOGOUT" });
      return;
    }

    api.getMe()
      .then((res) => {
        if (res.user) {
          dispatch({ type: "SET_USER", payload: { user: { uid: res.user.uid || res.user._id }, userData: res.user } });
          trackLocation();
        } else {
          dispatch({ type: "LOGOUT" });
        }
      })
      .catch(() => {
        api.removeToken();
        dispatch({ type: "LOGOUT" });
      });
  }, []);

  const handleLogin = async (email, password) => {
    const res = await api.login({ email, password });
    api.setToken(res.token);
    dispatch({ type: "SET_USER", payload: { user: { uid: res.user.uid || res.user._id }, userData: res.user } });
    trackLocation(true);
    return res;
  };

  const handleRegister = async (data) => {
    const res = await api.register(data);
    return res;
  };

  const handleLogout = () => {
    api.removeToken();
    dispatch({ type: "LOGOUT" });
  };

  useEffect(() => {
    const onUnload = () => deactivateOnUnload();
    window.addEventListener('beforeunload', onUnload);
    return () => window.removeEventListener('beforeunload', onUnload);
  }, []);

  return <AuthContext.Provider value={{ ...state, handleLogin, handleRegister, handleLogout }}>{children}</AuthContext.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);
