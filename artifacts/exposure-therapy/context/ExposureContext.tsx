import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

export type VoiceMode = "device" | "ai";

export type SessionMode = "exposure" | "emotion";

export interface CompletedSession {
  id: string;
  sessionMode?: SessionMode;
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
  sessionMode: SessionMode;
  setSessionMode: (mode: SessionMode) => void;
  emotionName: string;
  setEmotionName: (name: string) => void;
  anxietyBefore: number | null;
  setAnxietyBefore: (n: number) => void;
  sessions: CompletedSession[];
  saveSession: (session: Omit<CompletedSession, "id">) => Promise<void>;
  clearSetup: () => void;
  voiceMode: VoiceMode;
  setVoiceMode: (mode: VoiceMode) => void;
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
  sessionMode: "exposure",
  setSessionMode: () => {},
  emotionName: "",
  setEmotionName: () => {},
  anxietyBefore: null,
  setAnxietyBefore: () => {},
  sessions: [],
  saveSession: async () => {},
  clearSetup: () => {},
  voiceMode: "device",
  setVoiceMode: () => {},
});

const STORAGE_KEY = "@faceit_sessions";

const VOICE_MODE_KEY = "@faceit_voice_mode";

export function ExposureProvider({ children }: { children: React.ReactNode }) {
  const [setup, setSetupState] = useState<SessionSetup>(defaultSetup);
  const [scenarios, setScenariosState] = useState<ScenarioLevel[]>([]);
  const [sessionMode, setSessionModeState] = useState<SessionMode>("exposure");
  const [emotionName, setEmotionNameState] = useState("");
  const [anxietyBefore, setAnxietyBeforeState] = useState<number | null>(null);
  const [sessions, setSessions] = useState<CompletedSession[]>([]);
  const [voiceMode, setVoiceModeState] = useState<VoiceMode>("device");

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((raw) => {
      if (raw) { try { setSessions(JSON.parse(raw)); } catch {} }
    });
    AsyncStorage.getItem(VOICE_MODE_KEY).then((raw) => {
      if (raw === "ai" || raw === "device") setVoiceModeState(raw);
    });
  }, []);

  const setSetup = useCallback((s: SessionSetup) => setSetupState(s), []);
  const setScenarios = useCallback((s: ScenarioLevel[]) => setScenariosState(s), []);
  const setSessionMode = useCallback((m: SessionMode) => setSessionModeState(m), []);
  const setEmotionName = useCallback((n: string) => setEmotionNameState(n), []);
  const setAnxietyBefore = useCallback((n: number) => setAnxietyBeforeState(n), []);
  const setVoiceMode = useCallback((m: VoiceMode) => {
    setVoiceModeState(m);
    AsyncStorage.setItem(VOICE_MODE_KEY, m);
  }, []);

  const clearSetup = useCallback(() => {
    setSetupState(defaultSetup);
    setScenariosState([]);
    setSessionModeState("exposure");
    setEmotionNameState("");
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
    <ExposureContext.Provider value={{
      setup, setSetup,
      scenarios, setScenarios,
      sessionMode, setSessionMode,
      emotionName, setEmotionName,
      anxietyBefore, setAnxietyBefore,
      sessions, saveSession,
      clearSetup,
      voiceMode, setVoiceMode,
    }}>
      {children}
    </ExposureContext.Provider>
  );
}

export function useExposure() {
  return useContext(ExposureContext);
}
