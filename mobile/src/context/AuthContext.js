import React, { createContext, useContext, useReducer, useEffect, useState } from "react";
import { Alert, ActivityIndicator } from "react-native";
import { supabase } from "../supabaseClient";

const initialState = {
  user: null,
  session: null,
  loading: true,
  error: null,
};

function reducer(state, action) {
  switch (action.type) {
    case "SET_USER":
      return { ...state, user: action.payload, session: action.session, loading: false };
    case "SET_LOADING":
      return { ...state, loading: action.payload };
    case "SET_ERROR":
      return { ...state, error: action.payload, loading: false };
    case "CLEAR_ERROR":
      return { ...state, error: null };
    case "SIGNOUT":
      return { ...state, user: null, session: null, error: null };
    default:
      return state;
  }
}

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [state, dispatch] = useReducer(reducer, initialState);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);

    // Check for existing session
    supabase.auth.getSession().then(({ data: { session }, error }) => {
      if (error) {
        dispatch({ type: "SET_ERROR", payload: error.message });
        dispatch({ type: "SET_LOADING", payload: false });
        return;
      }
      if (session) {
        dispatch({
          type: "SET_USER",
          payload: session.user,
          session,
        });
      } else {
        dispatch({ type: "SET_LOADING", payload: false });
      }
    });

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED") {
        dispatch({
          type: "SET_USER",
          payload: session.user,
          session,
        });
      } else if (event === "SIGNED_OUT") {
        dispatch({ type: "SIGNOUT" });
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  if (!mounted) {
    return null;
  }

  const signIn = async (email, password) => {
    dispatch({ type: "SET_LOADING", payload: true });
    dispatch({ type: "CLEAR_ERROR" });
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) throw error;
      dispatch({ type: "SET_USER", payload: data.user, session: data.session });
    } catch (err) {
      dispatch({ type: "SET_ERROR", payload: err.message });
      Alert.alert("Sign in failed", err.message);
    }
  };

  const signUp = async (email, password) => {
    dispatch({ type: "SET_LOADING", payload: true });
    dispatch({ type: "CLEAR_ERROR" });
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
      });
      if (error) throw error;
      if (data.user) {
        dispatch({ type: "SET_USER", payload: data.user, session: data.session });
      } else {
        Alert.alert(
          "Sign up successful",
          "Please check your email to confirm your account."
        );
        dispatch({ type: "SET_LOADING", payload: false });
      }
    } catch (err) {
      dispatch({ type: "SET_ERROR", payload: err.message });
      Alert.alert("Sign up failed", err.message);
    }
  };

  const signOut = async () => {
    dispatch({ type: "SET_LOADING", payload: true });
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      dispatch({ type: "SIGNOUT" });
    } catch (err) {
      dispatch({ type: "SET_ERROR", payload: err.message });
      Alert.alert("Sign out failed", err.message);
    }
  };

  const getToken = async () => {
    if (!state.session) return null;
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token || null;
  };

  return (
    <AuthContext.Provider
      value={{
        user: state.user,
        session: state.session,
        loading: state.loading,
        error: state.error,
        signIn,
        signUp,
        signOut,
        getToken,
        clearError: () => dispatch({ type: "CLEAR_ERROR" }),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
