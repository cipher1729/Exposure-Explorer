import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import * as Speech from "expo-speech";
import { Audio } from "expo-av";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert,
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useExposure, type ScenarioLevel } from "@/context/ExposureContext";
import { BreathCircle } from "@/components/BreathCircle";

const API_BASE = process.env.EXPO_PUBLIC_DOMAIN
  ? `https://${process.env.EXPO_PUBLIC_DOMAIN}/api`
  : "http://localhost:8080/api";

type BgSound = "none" | "rain" | "ambient";

type BgMusicController = {
  setVolume: (v: number) => void;
  stop: () => void;
};

const BG_VOLUME = 0.18;

const BG_AUDIO_NATIVE: Record<Exclude<BgSound, "none">, string> = {
  rain: "https://cdn.freesound.org/previews/531/531953_7109744-lq.mp3",
  ambient: "https://cdn.freesound.org/previews/603/603779_5674468-lq.mp3",
};

async function createBgMusicController(
  type: Exclude<BgSound, "none">
): Promise<BgMusicController | null> {
  if (Platform.OS === "web") {
    const AudioCtx =
      (window as any).AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return null;
    const ctx = new AudioCtx() as AudioContext;
    const gain = ctx.createGain();
    gain.gain.value = BG_VOLUME;
    gain.connect(ctx.destination);

    if (type === "rain") {
      const rate = ctx.sampleRate;
      const buf = ctx.createBuffer(1, rate * 3, rate);
      const d = buf.getChannelData(0);
      let b0=0,b1=0,b2=0,b3=0,b4=0,b5=0,b6=0;
      for (let i = 0; i < d.length; i++) {
        const w = Math.random() * 2 - 1;
        b0=0.99886*b0+w*0.0555179; b1=0.99332*b1+w*0.0750759;
        b2=0.96900*b2+w*0.1538520; b3=0.86650*b3+w*0.3104856;
        b4=0.55000*b4+w*0.5329522; b5=-0.7616*b5-w*0.0168980;
        d[i]=(b0+b1+b2+b3+b4+b5+b6+w*0.5362)/7; b6=w*0.115926;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf; src.loop = true;
      const filt = ctx.createBiquadFilter();
      filt.type = "lowpass"; filt.frequency.value = 700;
      src.connect(filt); filt.connect(gain); src.start();
      return {
        setVolume: (v) => gain.gain.setTargetAtTime(v, ctx.currentTime, 0.25),
        stop: () => { try { src.stop(); ctx.close(); } catch {} },
      };
    } else {
      const freqs = [174.6, 174.3, 87.3];
      const oscs: OscillatorNode[] = freqs.map((f, i) => {
        const osc = ctx.createOscillator();
        osc.type = "sine"; osc.frequency.value = f;
        const og = ctx.createGain(); og.gain.value = i === 2 ? 0.15 : 0.425;
        osc.connect(og); og.connect(gain); osc.start();
        return osc;
      });
      return {
        setVolume: (v) => gain.gain.setTargetAtTime(v, ctx.currentTime, 0.4),
        stop: () => { try { oscs.forEach(o => o.stop()); ctx.close(); } catch {} },
      };
    }
  } else {
    const url = BG_AUDIO_NATIVE[type];
    const { sound } = await Audio.Sound.createAsync(
      { uri: url },
      { shouldPlay: true, isLooping: true, volume: BG_VOLUME }
    );
    return {
      setVolume: (v) => sound.setVolumeAsync(v).catch(() => {}),
      stop: () => { sound.stopAsync().catch(() => {}); sound.unloadAsync().catch(() => {}); },
    };
  }
}

const LEVEL_DURATION = 60;
const NUM_LEVELS = 5;
const TOTAL_DURATION = LEVEL_DURATION * NUM_LEVELS;

const EXPOSURE_LEVEL_META = [
  { color: "#E8A87C", bgColor: "#0E0A07", breathInstruction: "Breathe slowly" },
  { color: "#E07B54", bgColor: "#120A06", breathInstruction: "Slow your breath" },
  { color: "#D05830", bgColor: "#140906", breathInstruction: "Breathe through it" },
  { color: "#B84020", bgColor: "#120704", breathInstruction: "Keep breathing" },
  { color: "#A03010", bgColor: "#100604", breathInstruction: "You're doing it" },
];

const EMOTION_LEVEL_META = [
  { color: "#7BA3C8", bgColor: "#06080F", breathInstruction: "Breathe into it" },
  { color: "#6B7FBA", bgColor: "#07091A", breathInstruction: "Stay open" },
  { color: "#7060AA", bgColor: "#0A0718", breathInstruction: "Let it come" },
  { color: "#8050A0", bgColor: "#0C0618", breathInstruction: "Surrender" },
  { color: "#9840A0", bgColor: "#0E0517", breathInstruction: "You're still here" },
];

const EXPOSURE_FALLBACK: ScenarioLevel[] = [
  { number: 1, name: "Approach", cue_a: "Place yourself at the edge of this situation. It's beginning. Don't run.", cue_b: "Notice the first wave of dread rising. Let it come.", cue_c: "Your body is responding. Good. Stay with it." },
  { number: 2, name: "Acknowledge", cue_a: "You are moving closer. The feared thing is becoming real.", cue_b: "Feel the full reality of what you fear. Don't cut the scene short.", cue_c: "The dread is rising. Maybe shame. Maybe panic. Stay." },
  { number: 3, name: "Inhabit", cue_a: "You are fully inside the situation now. Don't look away.", cue_b: "Imagine the feared outcome in detail. The loss. The humiliation. Stay.", cue_c: "Every part of you wants to escape. Don't. This is survivable." },
  { number: 4, name: "Challenge", cue_a: "The peak. Your chest is tight. Your mind is racing. Stay.", cue_b: "Even if the worst happened — you would still be here. Still breathing.", cue_c: "The wave is massive. And you haven't broken. Hold on." },
  { number: 5, name: "Confront", cue_a: "Final minute. No escape. No distraction. Just you and the fear.", cue_b: "Let the full flood happen. Every second you stay, the fear loses power.", cue_c: "You stayed. You faced it. You didn't run. That changes something permanently." },
];

const EMOTION_FALLBACK: ScenarioLevel[] = [
  { number: 1, name: "Notice", cue_a: "It's already here. Feel where it lives in your body. Don't explain it — just locate it.", cue_b: "Notice the weight of it. The temperature. The tightness or hollowness. Stay with that.", cue_c: "You've been looking away from this. Don't look away now. It's just a feeling." },
  { number: 2, name: "Open", cue_a: "Stop bracing against it. The resistance costs more than the feeling itself.", cue_b: "Let it get bigger. Don't shrink from it. You don't have to make it smaller.", cue_c: "Your chest may feel it now. Your throat. Your gut. Good. Don't minimize that." },
  { number: 3, name: "Flood", cue_a: "Stop managing it. Open the door all the way. Let the full wave come.", cue_b: "You've been spending enormous energy keeping this at arm's length. Put the energy down.", cue_c: "The feeling is doing what feelings do — moving through. Let it move. Don't block it." },
  { number: 4, name: "Surrender", cue_a: "Stop trying to understand it. Stop trying to fix it. Just feel it completely.", cue_b: "It's not going to eat you alive. But it needs to be fully felt. Stay here.", cue_c: "Every second you stay inside this without running, you prove something to yourself." },
  { number: 5, name: "Present", cue_a: "You let it fully in. You are still here. You are still breathing.", cue_b: "This is what it means to be alive — to hold this completely and still exist.", cue_c: "You didn't die. You didn't break. You felt it. That changes what you know about yourself." },
];

function padTime(n: number) {
  return n.toString().padStart(2, "0");
}

export default function SessionScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { setup, scenarios, sessionMode, emotionName, setAnxietyBefore, voiceMode, setVoiceMode } = useExposure();

  const isEmotionMode = sessionMode === "emotion";
  const LEVEL_META = isEmotionMode ? EMOTION_LEVEL_META : EXPOSURE_LEVEL_META;
  const FALLBACK = isEmotionMode ? EMOTION_FALLBACK : EXPOSURE_FALLBACK;
  const activeLevels = scenarios.length === NUM_LEVELS ? scenarios : FALLBACK;

  const [preSession, setPreSession] = useState(true);
  const [preAnxiety, setPreAnxiety] = useState(isEmotionMode ? 6 : 7);
  const [elapsed, setElapsed] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [sessionDone, setSessionDone] = useState(false);
  const [voiceDisplay, setVoiceDisplay] = useState("");
  const [bgSoundChoice, setBgSoundChoice] = useState<BgSound>("none");
  const [showExitModal, setShowExitModal] = useState(false);

  const spokenRef = useRef(new Set<string>());
  const prevLevelRef = useRef(-1);
  const bgAnim = useRef(new Animated.Value(0)).current;
  const voiceOpacity = useRef(new Animated.Value(0)).current;
  const voiceAnimRef = useRef<any>(null);
  const activeSoundRef = useRef<any>(null);
  const bgMusicRef = useRef<BgMusicController | null>(null);

  const unduckBg = useCallback(() => {
    setTimeout(() => bgMusicRef.current?.setVolume(BG_VOLUME), 400);
  }, []);

  const playAICue = useCallback(async (text: string) => {
    try {
      const url = `${API_BASE}/tts?text=${encodeURIComponent(text)}&voice=nova`;
      if (Platform.OS === "web") {
        const audio = new (window as any).Audio(url);
        audio.onended = () => bgMusicRef.current?.setVolume(BG_VOLUME);
        audio.onerror = () => bgMusicRef.current?.setVolume(BG_VOLUME);
        audio.play();
        return;
      }
      await Audio.setAudioModeAsync({ playsInSilentModeIOS: true });
      if (activeSoundRef.current) {
        await activeSoundRef.current.stopAsync().catch(() => {});
        await activeSoundRef.current.unloadAsync().catch(() => {});
      }
      const { sound } = await Audio.Sound.createAsync({ uri: url }, { shouldPlay: true });
      activeSoundRef.current = sound;
      sound.setOnPlaybackStatusUpdate((status: any) => {
        if (status.isLoaded && status.didJustFinish) {
          bgMusicRef.current?.setVolume(BG_VOLUME);
          sound.unloadAsync().catch(() => {});
          if (activeSoundRef.current === sound) activeSoundRef.current = null;
        }
      });
    } catch {
      bgMusicRef.current?.setVolume(BG_VOLUME);
      Speech.speak(text);
    }
  }, [unduckBg]);

  const isWeb = Platform.OS === "web";
  const topPad = isWeb ? 67 : insets.top;
  const bottomPad = isWeb ? 34 : insets.bottom;

  const currentLevelIndex = Math.min(Math.floor(elapsed / LEVEL_DURATION), NUM_LEVELS - 1);
  const meta = LEVEL_META[currentLevelIndex];
  const level = activeLevels[currentLevelIndex];
  const levelElapsed = elapsed % LEVEL_DURATION;
  const totalProgress = Math.min(elapsed / TOTAL_DURATION, 1);
  const levelTimeLeft = LEVEL_DURATION - levelElapsed;

  const voiceSchedule: Array<{ elapsed: number; id: string; text: string }> = [];
  for (let li = 0; li < NUM_LEVELS; li++) {
    const base = li * LEVEL_DURATION;
    const l = activeLevels[li];
    voiceSchedule.push({ elapsed: base + 2, id: `l${li}-a`, text: l.cue_a });
    voiceSchedule.push({ elapsed: base + 22, id: `l${li}-b`, text: l.cue_b });
    voiceSchedule.push({ elapsed: base + 42, id: `l${li}-c`, text: l.cue_c });
  }

  useEffect(() => {
    Animated.timing(bgAnim, {
      toValue: currentLevelIndex,
      duration: 2000,
      useNativeDriver: false,
    }).start();
  }, [currentLevelIndex]);

  useEffect(() => {
    if (prevLevelRef.current !== currentLevelIndex && currentLevelIndex > 0) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    prevLevelRef.current = currentLevelIndex;
  }, [currentLevelIndex]);

  const showVoiceDisplay = (text: string) => {
    setVoiceDisplay(text);
    if (voiceAnimRef.current) voiceAnimRef.current.stop();
    voiceOpacity.setValue(0);
    voiceAnimRef.current = Animated.sequence([
      Animated.timing(voiceOpacity, { toValue: 1, duration: 500, useNativeDriver: false }),
      Animated.delay(15000),
      Animated.timing(voiceOpacity, { toValue: 0, duration: 700, useNativeDriver: false }),
    ]);
    voiceAnimRef.current.start();
  };

  useEffect(() => {
    if (preSession || isPaused || sessionDone) return;
    const cue = voiceSchedule.find((c) => c.elapsed === elapsed);
    if (!cue || spokenRef.current.has(cue.id)) return;
    spokenRef.current.add(cue.id);

    showVoiceDisplay(cue.text);

    if (!isMuted) {
      bgMusicRef.current?.setVolume(0);
      if (voiceMode === "ai") {
        playAICue(cue.text);
      } else {
        const levelFrac = currentLevelIndex / (NUM_LEVELS - 1);
        const pitch = isEmotionMode
          ? 1.05 - levelFrac * 0.1
          : 1.0 - levelFrac * 0.25;
        const rate = isEmotionMode
          ? 0.72 + levelFrac * 0.04
          : 0.78 + levelFrac * 0.06;
        Speech.stop();
        Speech.speak(cue.text, {
          pitch, rate, language: "en-US",
          onDone: () => bgMusicRef.current?.setVolume(BG_VOLUME),
          onError: () => bgMusicRef.current?.setVolume(BG_VOLUME),
        });
      }
    } else {
      // Muted — no cue but still show display; don't duck
    }
  }, [elapsed, isPaused, sessionDone, isMuted, voiceMode]);

  useEffect(() => {
    if (isPaused) {
      Speech.stop();
      activeSoundRef.current?.stopAsync().catch(() => {});
      bgMusicRef.current?.setVolume(0);
    } else if (!preSession) {
      bgMusicRef.current?.setVolume(BG_VOLUME);
    }
  }, [isPaused, preSession]);

  useEffect(() => {
    if (preSession || isPaused || sessionDone) return;
    const timer = setInterval(() => {
      setElapsed((prev) => {
        if (prev + 1 >= TOTAL_DURATION) {
          setSessionDone(true);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          return TOTAL_DURATION;
        }
        return prev + 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [preSession, isPaused, sessionDone]);

  useEffect(() => {
    if (!sessionDone) return;
    const t = setTimeout(() => {
      Speech.stop();
      router.replace("/reflection");
    }, 3500);
    return () => clearTimeout(t);
  }, [sessionDone]);

  useEffect(() => () => {
    Speech.stop();
    activeSoundRef.current?.stopAsync().catch(() => {});
    activeSoundRef.current?.unloadAsync().catch(() => {});
    bgMusicRef.current?.stop();
    bgMusicRef.current = null;
  }, []);

  const bgColor = bgAnim.interpolate({
    inputRange: [0, 1, 2, 3, 4],
    outputRange: LEVEL_META.map((m) => m.bgColor),
  });

  const handleBeginSession = () => {
    setAnxietyBefore(preAnxiety);
    if (bgSoundChoice !== "none") {
      createBgMusicController(bgSoundChoice as Exclude<BgSound, "none">)
        .then((ctrl) => { if (ctrl) bgMusicRef.current = ctrl; })
        .catch(() => {});
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setPreSession(false);
  };

  const stopAllAudio = () => {
    Speech.stop();
    activeSoundRef.current?.stopAsync().catch(() => {});
    bgMusicRef.current?.stop();
    bgMusicRef.current = null;
  };

  const handleEndEarly = () => {
    setShowExitModal(true);
  };

  const toggleMute = () => {
    if (!isMuted) Speech.stop();
    setIsMuted((m) => !m);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const togglePause = () => {
    setIsPaused((p) => !p);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const preAccent = isEmotionMode ? "#7BA3C8" : "#E8A87C";
  const preBg = isEmotionMode ? "#060A14" : "#0E0A07";

  if (preSession) {
    return (
      <View style={[preStyles.root, { backgroundColor: preBg }]}>
        <View style={[preStyles.inner, { paddingTop: topPad + 24, paddingBottom: bottomPad + 32 }]}>
          <View style={preStyles.top}>
            <Pressable onPress={() => router.back()} hitSlop={12}>
              <Feather name="arrow-left" size={20} color={preAccent + "66"} />
            </Pressable>
          </View>

          <View style={preStyles.content}>
            <View style={[preStyles.iconWrap, { borderColor: preAccent + "33" }]}>
              <Feather name={isEmotionMode ? "heart" : "activity"} size={28} color={preAccent} />
            </View>
            <Text style={[preStyles.heading, { color: preAccent, fontFamily: "Inter_700Bold" }]}>
              Before we begin
            </Text>
            <Text style={[preStyles.sub, { color: preAccent + "88", fontFamily: "Inter_400Regular" }]}>
              {isEmotionMode
                ? `Rate the intensity of ${emotionName || "this emotion"} right now`
                : "Rate your anxiety right now, in this moment"}
            </Text>

            <View style={preStyles.scoreDisplay}>
              <Text style={[preStyles.scoreNum, { color: preAccent, fontFamily: "Inter_700Bold" }]}>
                {preAnxiety}
              </Text>
              <Text style={[preStyles.scoreLabel, { color: preAccent + "66", fontFamily: "Inter_400Regular" }]}>
                {preAnxiety <= 2 ? (isEmotionMode ? "barely there" : "minimal") : preAnxiety <= 4 ? (isEmotionMode ? "present" : "mild") : preAnxiety <= 6 ? (isEmotionMode ? "heavy" : "moderate") : preAnxiety <= 8 ? (isEmotionMode ? "intense" : "high") : (isEmotionMode ? "overwhelming" : "extreme")}
              </Text>
            </View>

            <View style={preStyles.sliderRow}>
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                <Pressable
                  key={n}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setPreAnxiety(n);
                  }}
                  style={[
                    preStyles.dot,
                    {
                      backgroundColor: n <= preAnxiety ? preAccent : isEmotionMode ? "#0C1525" : "#2A2420",
                      borderColor: n === preAnxiety ? preAccent : isEmotionMode ? "#1A2A3A" : "#3A3020",
                      width: n === preAnxiety ? 38 : 26,
                      height: n === preAnxiety ? 38 : 26,
                      borderRadius: n === preAnxiety ? 19 : 13,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: n <= preAnxiety ? preBg : isEmotionMode ? "#3A5A7A" : "#6A5A4A",
                      fontFamily: "Inter_600SemiBold",
                      fontSize: n === preAnxiety ? 14 : 11,
                    }}
                  >
                    {n}
                  </Text>
                </Pressable>
              ))}
            </View>

            <View style={preStyles.sliderLabels}>
              <Text style={[preStyles.sliderLabel, { color: preAccent + "44", fontFamily: "Inter_400Regular" }]}>None</Text>
              <Text style={[preStyles.sliderLabel, { color: preAccent + "44", fontFamily: "Inter_400Regular" }]}>
                {isEmotionMode ? "Overwhelming" : "Extreme"}
              </Text>
            </View>
          </View>

          <View style={preStyles.voiceToggleWrap}>
            <Text style={[preStyles.voiceToggleLabel, { color: preAccent + "55", fontFamily: "Inter_400Regular" }]}>
              Background
            </Text>
            <View style={[preStyles.voiceToggleRow, { borderColor: preAccent + "22", backgroundColor: preAccent + "08" }]}>
              {([
                { key: "none", label: "None", icon: "slash" },
                { key: "rain", label: "Rain", icon: "cloud-drizzle" },
                { key: "ambient", label: "Ambient", icon: "music" },
              ] as const).map((opt) => (
                <Pressable
                  key={opt.key}
                  onPress={() => setBgSoundChoice(opt.key)}
                  style={[
                    preStyles.voiceToggleBtn,
                    bgSoundChoice === opt.key && { backgroundColor: preAccent + "28", borderColor: preAccent + "55" },
                  ]}
                >
                  <Feather name={opt.icon} size={13} color={bgSoundChoice === opt.key ? preAccent : preAccent + "44"} />
                  <Text style={[preStyles.voiceToggleBtnText, { color: bgSoundChoice === opt.key ? preAccent : preAccent + "44", fontFamily: bgSoundChoice === opt.key ? "Inter_600SemiBold" : "Inter_400Regular" }]}>
                    {opt.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          <View style={preStyles.voiceToggleWrap}>
            <Text style={[preStyles.voiceToggleLabel, { color: preAccent + "55", fontFamily: "Inter_400Regular" }]}>
              Voice
            </Text>
            <View style={[preStyles.voiceToggleRow, { borderColor: preAccent + "22", backgroundColor: preAccent + "08" }]}>
              <Pressable
                onPress={() => setVoiceMode("device")}
                style={[
                  preStyles.voiceToggleBtn,
                  voiceMode === "device" && { backgroundColor: preAccent + "28", borderColor: preAccent + "55" },
                ]}
              >
                <Feather name="cpu" size={13} color={voiceMode === "device" ? preAccent : preAccent + "44"} />
                <Text style={[preStyles.voiceToggleBtnText, { color: voiceMode === "device" ? preAccent : preAccent + "44", fontFamily: voiceMode === "device" ? "Inter_600SemiBold" : "Inter_400Regular" }]}>
                  Device
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setVoiceMode("ai")}
                style={[
                  preStyles.voiceToggleBtn,
                  voiceMode === "ai" && { backgroundColor: preAccent + "28", borderColor: preAccent + "55" },
                ]}
              >
                <Feather name="zap" size={13} color={voiceMode === "ai" ? preAccent : preAccent + "44"} />
                <Text style={[preStyles.voiceToggleBtnText, { color: voiceMode === "ai" ? preAccent : preAccent + "44", fontFamily: voiceMode === "ai" ? "Inter_600SemiBold" : "Inter_400Regular" }]}>
                  AI Voice
                </Text>
                <Text style={[preStyles.voiceToggleCost, { color: preAccent + "44", fontFamily: "Inter_400Regular" }]}>
                  ~4¢
                </Text>
              </Pressable>
            </View>
            {voiceMode === "ai" && (
              <Text style={[preStyles.voiceToggleHint, { color: preAccent + "44", fontFamily: "Inter_400Regular" }]}>
                Natural AI narrator via OpenAI · plays on device &amp; web
              </Text>
            )}
          </View>

          <Pressable
            onPress={handleBeginSession}
            style={({ pressed }) => [
              preStyles.beginBtn,
              { backgroundColor: preAccent, opacity: pressed ? 0.85 : 1 },
            ]}
          >
            <Feather name="play" size={18} color={preBg} />
            <Text style={[preStyles.beginBtnText, { color: preBg, fontFamily: "Inter_700Bold" }]}>
              Begin Session
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <Animated.View style={[styles.root, { backgroundColor: bgColor as any }]}>
      <View style={[styles.header, { paddingTop: topPad + 8 }]}>
        <Pressable onPress={handleEndEarly} hitSlop={12}>
          <Feather name="x" size={22} color={meta.color + "AA"} />
        </Pressable>
        <View style={styles.headerCenter}>
          <Text style={[styles.levelName, { color: meta.color, fontFamily: "Inter_700Bold" }]}>
            {level.name}
          </Text>
          <Text style={[styles.levelNum, { color: meta.color + "77", fontFamily: "Inter_400Regular" }]}>
            Phase {currentLevelIndex + 1} of {NUM_LEVELS}
          </Text>
        </View>
        <View style={styles.headerRight}>
          <Pressable onPress={toggleMute} hitSlop={12}>
            <Feather name={isMuted ? "volume-x" : "volume-2"} size={20} color={meta.color + "AA"} />
          </Pressable>
          <Pressable onPress={togglePause} hitSlop={12}>
            <Feather name={isPaused ? "play" : "pause"} size={20} color={meta.color + "AA"} />
          </Pressable>
        </View>
      </View>

      <Animated.View
        style={[
          styles.voiceCard,
          {
            borderColor: meta.color + "44",
            backgroundColor: meta.color + "12",
            opacity: voiceOpacity,
          },
        ]}
      >
        <Feather
          name={isMuted ? "eye" : "mic"}
          size={12}
          color={meta.color + "88"}
          style={{ marginTop: 3 }}
        />
        <Text style={[styles.voiceText, { color: meta.color + "EE", fontFamily: "Inter_400Regular" }]}>
          {voiceDisplay}
        </Text>
      </Animated.View>

      <View style={styles.body}>
        <BreathCircle
          accentColor={meta.color}
          instruction={isPaused ? "Paused" : meta.breathInstruction}
          size={152}
        />

        <Text style={[styles.timer, { color: meta.color, fontFamily: "Inter_700Bold" }]}>
          {padTime(Math.floor(levelTimeLeft / 60))}:{padTime(levelTimeLeft % 60)}
        </Text>

        {isEmotionMode ? (
          <View style={[styles.avoidancePill, { borderColor: meta.color + "33" }]}>
            <Feather name="heart" size={12} color={meta.color + "55"} />
            <Text style={[styles.avoidanceText, { color: meta.color + "77", fontFamily: "Inter_400Regular" }]}>
              Feel: {emotionName}
            </Text>
          </View>
        ) : setup.avoidances.length > 0 ? (
          <View style={[styles.avoidancePill, { borderColor: meta.color + "33" }]}>
            <Feather name="shield-off" size={12} color={meta.color + "55"} />
            <Text style={[styles.avoidanceText, { color: meta.color + "77", fontFamily: "Inter_400Regular" }]}>
              Resist: {setup.avoidances[0]}
            </Text>
          </View>
        ) : null}
      </View>

      <View style={[styles.progressSection, { paddingBottom: bottomPad + 20 }]}>
        <View style={styles.levelDots}>
          {LEVEL_META.map((m, i) => (
            <View
              key={i}
              style={[
                styles.levelDot,
                {
                  backgroundColor: i <= currentLevelIndex ? m.color : isEmotionMode ? "#111828" : "#2A2420",
                  opacity: i === currentLevelIndex ? 1 : i < currentLevelIndex ? 0.5 : 0.2,
                  width: i === currentLevelIndex ? 22 : 8,
                },
              ]}
            />
          ))}
        </View>
        <View style={[styles.progressTrack, { backgroundColor: isEmotionMode ? "#111828" : "#2A2420" }]}>
          <View
            style={[
              styles.progressFill,
              { backgroundColor: meta.color, width: `${totalProgress * 100}%` as any },
            ]}
          />
        </View>
        <Text style={[styles.totalTime, { color: isEmotionMode ? "#1A2A3A" : "#3A3030", fontFamily: "Inter_400Regular" }]}>
          {padTime(Math.floor(elapsed / 60))}:{padTime(elapsed % 60)} / 5:00
        </Text>
      </View>

      {showExitModal && (
        <View style={styles.exitOverlay}>
          <View style={[styles.exitCard, { backgroundColor: isEmotionMode ? "#0D1525" : "#1C1008", borderColor: meta.color + "33" }]}>
            <Text style={[styles.exitTitle, { color: meta.color, fontFamily: "Inter_700Bold" }]}>
              End this session?
            </Text>
            <Text style={[styles.exitSub, { color: meta.color + "88", fontFamily: "Inter_400Regular" }]}>
              You've completed {Math.round(totalProgress * 100)}% of the session.
            </Text>

            <Pressable
              onPress={() => setShowExitModal(false)}
              style={({ pressed }) => [styles.exitKeepBtn, { borderColor: meta.color + "44", opacity: pressed ? 0.7 : 1 }]}
            >
              <Feather name="play" size={15} color={meta.color} />
              <Text style={[styles.exitKeepText, { color: meta.color, fontFamily: "Inter_600SemiBold" }]}>Keep going</Text>
            </Pressable>

            <Pressable
              onPress={() => { stopAllAudio(); router.replace("/reflection"); }}
              style={({ pressed }) => [styles.exitSaveBtn, { backgroundColor: meta.color, opacity: pressed ? 0.85 : 1 }]}
            >
              <Feather name="save" size={15} color="#000" />
              <Text style={[styles.exitSaveText, { fontFamily: "Inter_600SemiBold" }]}>Save &amp; exit</Text>
            </Pressable>

            <Pressable
              onPress={() => { stopAllAudio(); router.replace("/(tabs)"); }}
              style={({ pressed }) => [styles.exitAbandonBtn, { opacity: pressed ? 0.7 : 1 }]}
            >
              <Text style={[styles.exitAbandonText, { color: meta.color + "55", fontFamily: "Inter_400Regular" }]}>
                Abandon without saving
              </Text>
            </Pressable>
          </View>
        </View>
      )}
    </Animated.View>
  );
}

const preStyles = StyleSheet.create({
  root: { flex: 1 },
  inner: { flex: 1, paddingHorizontal: 24 },
  top: { marginBottom: 8 },
  content: { flex: 1, alignItems: "center", justifyContent: "center", gap: 16 },
  iconWrap: {
    width: 64,
    height: 64,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  heading: { fontSize: 26, letterSpacing: -0.5 },
  sub: { fontSize: 14, textAlign: "center", lineHeight: 22, marginBottom: 8 },
  scoreDisplay: { alignItems: "center", marginBottom: 4 },
  scoreNum: { fontSize: 64, lineHeight: 72 },
  scoreLabel: { fontSize: 13, letterSpacing: 1, textTransform: "uppercase" },
  sliderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    width: "100%",
  },
  dot: {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
  },
  sliderLabels: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: "100%",
    marginTop: -4,
  },
  sliderLabel: { fontSize: 11 },
  voiceToggleWrap: { width: "100%", gap: 8 },
  voiceToggleLabel: { fontSize: 11, letterSpacing: 1, textTransform: "uppercase" },
  voiceToggleRow: {
    flexDirection: "row",
    borderRadius: 14,
    borderWidth: 1,
    overflow: "hidden",
    gap: 2,
    padding: 3,
  },
  voiceToggleBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: "transparent",
  },
  voiceToggleBtnText: { fontSize: 13 },
  voiceToggleCost: { fontSize: 11 },
  voiceToggleHint: { fontSize: 12, textAlign: "center", lineHeight: 17 },
  beginBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 18,
    borderRadius: 18,
    marginTop: 4,
  },
  beginBtnText: { fontSize: 17 },
});

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 24,
    paddingBottom: 8,
  },
  headerCenter: { alignItems: "center" },
  headerRight: { flexDirection: "row", gap: 16 },
  levelName: { fontSize: 17, letterSpacing: 1.5, textTransform: "uppercase" },
  levelNum: { fontSize: 11, marginTop: 2 },
  voiceCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    marginHorizontal: 20,
    marginBottom: 4,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    minHeight: 52,
  },
  voiceText: { fontSize: 13, lineHeight: 20, flex: 1, letterSpacing: 0.1 },
  body: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    gap: 22,
  },
  timer: { fontSize: 56, letterSpacing: -2 },
  avoidancePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  avoidanceText: { fontSize: 12 },
  progressSection: { paddingHorizontal: 24, alignItems: "center", gap: 10 },
  levelDots: { flexDirection: "row", alignItems: "center", gap: 6 },
  levelDot: { height: 8, borderRadius: 4 },
  progressTrack: { width: "100%", height: 3, borderRadius: 2, overflow: "hidden" },
  progressFill: { height: "100%", borderRadius: 2 },
  totalTime: { fontSize: 11, letterSpacing: 0.5 },
  exitOverlay: {
    position: "absolute",
    top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: "rgba(0,0,0,0.75)",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    zIndex: 99,
  },
  exitCard: {
    width: "100%",
    borderRadius: 24,
    borderWidth: 1,
    padding: 28,
    gap: 12,
    alignItems: "stretch",
  },
  exitTitle: { fontSize: 22, textAlign: "center", marginBottom: 4 },
  exitSub: { fontSize: 14, textAlign: "center", lineHeight: 20, marginBottom: 8 },
  exitKeepBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  exitKeepText: { fontSize: 15 },
  exitSaveBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
  },
  exitSaveText: { fontSize: 15, color: "#000" },
  exitAbandonBtn: { alignItems: "center", paddingVertical: 10 },
  exitAbandonText: { fontSize: 13 },
});
