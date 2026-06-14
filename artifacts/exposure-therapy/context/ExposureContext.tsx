import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

export interface CompletedSession {
  id: string;
  situation: string;
  fears: string[];
  avoidances: string[];
  completedAt: string;
  levelsCompleted: number;
  anxietyBefore: number;
  anxietyAfter: number;
  note: string;
}

export interface SessionSetup {
  situation: string;
  fears: string[];
  avoidances: string[];
}

interface ExposureContextType {
  setup: SessionSetup;
  setSetup: (setup: SessionSetup) => void;
  sessions: CompletedSession[];
  saveSession: (session: Omit<CompletedSession, "id">) => Promise<void>;
  clearSetup: () => void;
}

const defaultSetup: SessionSetup = {
  situation: "",
  fears: [],
  avoidances: [],
};

const ExposureContext = createContext<ExposureContextType>({
  setup: defaultSetup,
  setSetup: () => {},
  sessions: [],
  saveSession: async () => {},
  clearSetup: () => {},
});

const STORAGE_KEY = "@faceit_sessions";

export function ExposureProvider({ children }: { children: React.ReactNode }) {
  const [setup, setSetupState] = useState<SessionSetup>(defaultSetup);
  const [sessions, setSessions] = useState<CompletedSession[]>([]);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((raw) => {
      if (raw) {
        try {
          setSessions(JSON.parse(raw));
        } catch {}
      }
    });
  }, []);

  const setSetup = useCallback((s: SessionSetup) => {
    setSetupState(s);
  }, []);

  const clearSetup = useCallback(() => {
    setSetupState(defaultSetup);
  }, []);

  const saveSession = useCallback(async (session: Omit<CompletedSession, "id">) => {
    const id = Date.now().toString() + Math.random().toString(36).substr(2, 9);
    const full: CompletedSession = { ...session, id };
    const updated = [full, ...sessions];
    setSessions(updated);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  }, [sessions]);

  return (
    <ExposureContext.Provider value={{ setup, setSetup, sessions, saveSession, clearSetup }}>
      {children}
    </ExposureContext.Provider>
  );
}

export function useExposure() {
  return useContext(ExposureContext);
}
