import { create } from "zustand";
import { persist } from "zustand/middleware";
import { ambientEngine, type AmbientSoundType } from "../audio/ambientNoise";
import { soundFx } from "../audio/synthAudio";
import { DAY_CUTOFF_HOUR, setDayCutoffHour } from "../utils/formatters";

interface SettingsState {
  theme: string;
  crtScanlines: boolean;
  soundVolume: number;
  isMuted: boolean;
  ambientType: AmbientSoundType;
  ambientVolume: number;
  autoStartBreaks: boolean;
  autoStartPomodoros: boolean;
  notificationsEnabled: boolean;
  vibrationEnabled: boolean;
  strictPenaltyEnabled: boolean;
  goalCelebrationEnabled: boolean;
  dailyCutoffHour: number;

  setTheme: (theme: string) => void;
  toggleCrtScanlines: () => void;
  setSoundVolume: (vol: number) => void;
  toggleMute: () => void;
  setAmbientType: (type: AmbientSoundType) => void;
  setAmbientVolume: (vol: number) => void;
  toggleAutoStartBreaks: () => void;
  toggleAutoStartPomodoros: () => void;
  toggleNotifications: () => Promise<boolean>;
  requestNotificationPermission: () => Promise<boolean>;
  toggleVibration: () => void;
  toggleStrictPenalty: () => void;
  toggleGoalCelebration: () => void;
  setDailyCutoffHour: (hour: number) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set, get) => ({
      theme: "default",
      crtScanlines: true,
      soundVolume: 0.5,
      isMuted: false,
      ambientType: "none",
      ambientVolume: 0.25,
      autoStartBreaks: false,
      autoStartPomodoros: false,
      notificationsEnabled: false,
      vibrationEnabled: true,
      strictPenaltyEnabled: true,
      goalCelebrationEnabled: true,
      dailyCutoffHour: DAY_CUTOFF_HOUR,

      setTheme: (theme) => {
        if (typeof document !== "undefined") {
          document.documentElement.setAttribute("data-theme", theme);
        }
        set({ theme });
      },

      toggleCrtScanlines: () => {
        soundFx.playClick();
        set((state) => ({ crtScanlines: !state.crtScanlines }));
      },

      setSoundVolume: (vol) => {
        soundFx.setVolume(vol);
        set({ soundVolume: vol });
      },

      toggleMute: () => {
        const nextMuted = !get().isMuted;
        soundFx.setMute(nextMuted);
        if (!nextMuted) {
          soundFx.playClick();
        }
        set({ isMuted: nextMuted });
      },

      setAmbientType: (type) => {
        ambientEngine.play(type);
        set({ ambientType: type });
      },

      setAmbientVolume: (vol) => {
        ambientEngine.setVolume(vol);
        set({ ambientVolume: vol });
      },

      toggleAutoStartBreaks: () => {
        soundFx.playClick();
        set((s) => ({ autoStartBreaks: !s.autoStartBreaks }));
      },

      toggleAutoStartPomodoros: () => {
        soundFx.playClick();
        set((s) => ({ autoStartPomodoros: !s.autoStartPomodoros }));
      },

      toggleNotifications: async () => {
        soundFx.playClick();
        const current = get().notificationsEnabled;
        if (current) {
          set({ notificationsEnabled: false });
          return false;
        }
        if (typeof window === "undefined" || !("Notification" in window)) {
          return false;
        }
        if (Notification.permission === "granted") {
          set({ notificationsEnabled: true });
          return true;
        }
        const res = await Notification.requestPermission();
        const granted = res === "granted";
        set({ notificationsEnabled: granted });
        return granted;
      },

      requestNotificationPermission: async () => {
        return get().toggleNotifications();
      },

      toggleVibration: () => {
        soundFx.playClick();
        set((s) => ({ vibrationEnabled: !s.vibrationEnabled }));
      },

      toggleStrictPenalty: () => {
        soundFx.playClick();
        set((s) => ({ strictPenaltyEnabled: !s.strictPenaltyEnabled }));
      },

      toggleGoalCelebration: () => {
        soundFx.playClick();
        set((s) => ({ goalCelebrationEnabled: !s.goalCelebrationEnabled }));
      },

      setDailyCutoffHour: (hour) => {
        const clamped = Math.max(0, Math.min(12, Math.round(hour)));
        soundFx.playClick();
        setDayCutoffHour(clamped);
        set({ dailyCutoffHour: clamped });
      },
    }),
    {
      name: "pixel-pomodoro-settings",
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        soundFx.setVolume(state.soundVolume ?? 0.5);
        soundFx.setMute(Boolean(state.isMuted));
        ambientEngine.setVolume(state.ambientVolume ?? 0.25);

        const cutoff =
          typeof state.dailyCutoffHour === "number"
            ? state.dailyCutoffHour
            : DAY_CUTOFF_HOUR;
        state.dailyCutoffHour = cutoff;
        setDayCutoffHour(cutoff);

        if (state.vibrationEnabled === undefined) state.vibrationEnabled = true;
        if (state.strictPenaltyEnabled === undefined)
          state.strictPenaltyEnabled = true;
        if (state.goalCelebrationEnabled === undefined)
          state.goalCelebrationEnabled = true;

        if (typeof document !== "undefined" && state.theme) {
          document.documentElement.setAttribute("data-theme", state.theme);
        }
      },
    },
  ),
);
