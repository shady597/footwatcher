import React, { createContext, useContext, useReducer, useCallback } from "react";
import * as api from "../api/client";

const initialState = {
  jobs: {},
  currentJobId: null,
  matches: [],
  loading: false,
  error: null,
};

function reducer(state, action) {
  switch (action.type) {
    case "SET_LOADING":
      return { ...state, loading: action.payload };
    case "SET_ERROR":
      return { ...state, error: action.payload, loading: false };
    case "JOB_CREATED":
      return {
        ...state,
        jobs: { ...state.jobs, [action.payload.job_id]: action.payload },
        currentJobId: action.payload.job_id,
        loading: false,
      };
    case "JOB_UPDATED":
      return {
        ...state,
        jobs: { ...state.jobs, [action.payload.job_id]: action.payload },
        loading: false,
      };
    case "MATCHES_LOADED":
      return { ...state, matches: action.payload, loading: false };
    case "CLEAR_ERROR":
      return { ...state, error: null };
    default:
      return state;
  }
}

export const JobContext = createContext(null);

export const JobProvider = ({ children }) => {
  const [state, dispatch] = useReducer(reducer, initialState);

  const createJob = useCallback(async (jobType, jobFn) => {
    dispatch({ type: "SET_LOADING", payload: true });
    try {
      const job = await jobFn();
      dispatch({ type: "JOB_CREATED", payload: job });
      return job;
    } catch (err) {
      dispatch({ type: "SET_ERROR", payload: err.message || "Job creation failed" });
      return null;
    }
  }, []);

  const pollJob = useCallback(async (jobId) => {
    try {
      const job = await api.getJob(jobId);
      dispatch({ type: "JOB_UPDATED", payload: job });
      return job;
    } catch (err) {
      dispatch({ type: "SET_ERROR", payload: err.message || "Failed to poll job" });
      return null;
    }
  }, []);

  const loadMatches = useCallback(async () => {
    dispatch({ type: "CLEAR_ERROR" });
    dispatch({ type: "SET_LOADING", payload: true });
    try {
      const data = await api.listMatches();
      dispatch({ type: "MATCHES_LOADED", payload: data.matches || [] });
    } catch (err) {
      dispatch({ type: "SET_ERROR", payload: err.message || "Failed to load matches" });
    }
  }, []);

  return (
    <JobContext.Provider value={{ ...state, createJob, pollJob, loadMatches }}>
      {children}
    </JobContext.Provider>
  );
};

export const useJob = () => {
  const context = useContext(JobContext);
  if (!context) {
    throw new Error("useJob must be used within a JobProvider");
  }
  return context;
};
