import { createContext, useContext, useReducer, useEffect } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, firestore } from "../config/firebase";

const AuthContext = createContext();

const authReducer = (state, action) => {
  switch (action.type) {
    case "SET_USER":
      return { ...state, user: action.payload.user, userData: action.payload.userData, loading: false };
    case "LOGOUT":
      return { ...state, user: null, userData: null, loading: false };
    default: return state;
  }
};

export const AuthProvider = ({ children }) => {
  const [state, dispatch] = useReducer(authReducer, { user: null, userData: null, loading: true });

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        dispatch({ type: "LOGOUT" });
        return;
      }

      try {
        const userRef = doc(firestore, "users", user.uid);
        let userDoc = await getDoc(userRef);

        // Registration writes this document right after the account is created,
        // so the first read can race ahead of the write. Wait briefly for it.
        for (let attempt = 0; attempt < 4 && !userDoc.exists(); attempt++) {
          await new Promise((resolve) => setTimeout(resolve, 250));
          userDoc = await getDoc(userRef);
        }

        dispatch({
          type: "SET_USER",
          payload: { user, userData: userDoc.exists() ? userDoc.data() : null },
        });
      } catch (error) {
        // Never leave `loading: true` — that would pin the app on ScreenLoader
        // forever if Firestore is unreachable or the read is denied.
        console.error("Failed to load user profile:", error);
        dispatch({ type: "LOGOUT" });
      }
    });
    return () => unsubscribe();
  }, []);

  const handleLogout = async () => { await signOut(auth); dispatch({ type: "LOGOUT" }); };

  return <AuthContext.Provider value={{ ...state, handleLogout }}>{children}</AuthContext.Provider>;
};

export const useAuth = () => useContext(AuthContext);