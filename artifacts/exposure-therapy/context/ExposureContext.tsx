import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

export interface CompletedSession {
  id: string;
  situation: string;
  details?: string;
  worstCase?: string;
  fears: string[];
  avoidances: string[];
  completedAt: string;
  levelsCompleted: number;
  anxietyBefore: number;
  anxietyAfter: number;
  note: string;
  scenarios?: ScenarioLevel[];
}

export interface SessionSetup {
  situation: string;
  details: string;
  worstCase: string;
  fears: string[];
  avoidances: string[];
}

export interface ScenarioLevel {
  number: number;
  name: string;
  cue_a: string;
  cue_b: string;
  cue_c: string;
}

interface ExposureContextType {
  setup: SessionSetup;
  setSetup: (setup: SessionSetup) => void;
  scenarios: ScenarioLevel[];
  setScenarios: (scenarios: ScenarioLevel[]) => void;
  anxietyBefore: number | null;
  setAnxietyBefore: (n: number) => void;
  sessions: CompletedSession[];
  saveSession: (session: Omit<CompletedSession, "id">) => Promise<void>;
  clearSetup: () => void;
}

const defaultSetup: SessionSetup = {
  situation: "",
  details: "",
  worstCase: "",
  fears: [],
  avoidances: [],
};

const ExposureContext = createContext<ExposureContextType>({
  setup: defaultSetup,
  setSetup: () => {},
  scenarios: [],
  setScenarios: () => {},
  anxietyBefore: null,
  setAnxietyBefore: () => {},
  sessions: [],
  saveSession: async () => {},
  clearSetup: () => {},
});

const STORAGE_KEY = "@faceit_sessions";

export function ExposureProvider({ children }: { children: React.ReactNode }) {
  const [setup, setSetupState] = useState<SessionSetup>(defaultSetup);
  const [scenarios, setScenariosState] = useState<ScenarioLevel[]>([]);
  const [anxietyBefore, setAnxietyBeforeState] = useState<number | null>(null);
  const [sessions, setSessions] = useState<CompletedSession[]>([]);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((raw) => {
      if (raw) {
        try { setSessions(JSON.parse(raw)); } catch {}
      }
    });
  }, []);

  const setSetup = useCallback((s: SessionSetup) => setSetupState(s), []);
  const setScenarios = useCallback((s: ScenarioLevel[]) => setScenariosState(s), []);
  const setAnxietyBefore = useCallback((n: number) => setAnxietyBeforeState(n), []);

  const clearSetup = useCallback(() => {
    setSetupState(defaultSetup);
    setScenariosState([]);
    setAnxietyBeforeState(null);
  }, []);

  const saveSession = useCallback(async (session: Omit<CompletedSession, "id">) => {
    const id = Date.now().toString() + Math.random().toString(36).substr(2, 9);
    const full: CompletedSession = { ...session, id };
    const updated = [full, ...sessions];
    setSessions(updated);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  }, [sessions]);

  return (
    <ExposureContext.Provider value={{ setup, setSetup, scenarios, setScenarios, anxietyBefore, setAnxietyBefore, sessions, saveSession, clearSetup }}>
      {children}
    </ExposureContext.Provider>
  );
}

export function useExposure() {
  return useContext(ExposureContext);
}
