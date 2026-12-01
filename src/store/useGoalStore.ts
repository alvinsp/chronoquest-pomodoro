import { create } from "zustand";
import { persist } from "zustand/middleware";
import confetti from "canvas-confetti";
import { soundFx } from "../audio/synthAudio";
import { useGamifyStore } from "./useGamifyStore";
import { useStatsStore } from "./useStatsStore";
import { useSettingsStore } from "./useSettingsStore";
import type { AchievedGoalRecord, Goal, Identity, SubTask } from "../types/goal";
import { DEFAULT_GOALS, DEFAULT_IDENTITIES } from "../utils/defaults";
import { getEffectiveDateString, getTodayDateString } from "../utils/formatters";

export interface GoalOutcomePayload {
  completed: boolean;
  achievedValue?: number;
  achievementNote?: string;
}

interface GoalState {
  identities: Identity[];
  goals: Goal[];
  achievedGoals: AchievedGoalRecord[];
  rewardedGoalKeys: string[];
  activeIdentityId: string;
  activeGoalId: string | null;

  setActiveIdentityId: (id: string) => void;
  setActiveGoalId: (id: string | null) => void;
  getActiveGoal: () => Goal | undefined;
  addIdentity: (identity: Omit<Identity, "id" | "createdAt">) => void;
  updateIdentity: (id: string, updates: Partial<Identity>) => void;
  deleteIdentity: (id: string) => void;

  addGoal: (
    goal: Omit<
      Goal,
      "id" | "createdAt" | "currentMinutes" | "currentSessions" | "completed"
    >,
  ) => void;
  updateGoal: (id: string, updates: Partial<Goal>) => void;
  deleteGoal: (id: string) => void;
  toggleGoalComplete: (id: string) => void;
  completeGoalWithOutcome: (id: string, outcome: GoalOutcomePayload) => void;
  deleteAchievedGoalRecord: (recordId: string) => void;
  clearAchievedGoalsHistory: () => void;

  // Called when a focus session finishes
  recordSessionProgress: (
    identityId: string,
    durationMinutes: number,
    specificGoalId?: string,
  ) => void;

  // Day-change auto refresh & manual refresh (configurable cutoff, default 07:00 AM WIB)
  checkAndRolloverDailyGoals: () => void;
  syncDailyGoalsWithSessions: () => void;
  resetDailyGoalsToToday: () => void;
  resetSingleGoalProgress: (goalId: string) => void;
  addSubTask: (goalId: string, title: string) => void;
  toggleSubTask: (goalId: string, subtaskId: string) => void;
  deleteSubTask: (goalId: string, subtaskId: string) => void;
}

function getGoalCycleDateKey(goal: Goal): string {
  if (goal.period === "daily") {
    return goal.date || getTodayDateString();
  }
  if (goal.period === "milestone") {
    if (goal.completedAt) {
      return getTodayDateString(new Date(goal.completedAt).getTime());
    }
    return getTodayDateString();
  }
  const now = new Date();
  const year = goal.year || now.getFullYear();
  if (goal.period === "monthly") {
    const month = goal.month || now.getMonth() + 1;
    return `${year}-${String(month).padStart(2, "0")}`;
  }
  return `${year}`;
}

function isMatchingArchiveRecord(record: AchievedGoalRecord, goal: Goal, cycleKey: string): boolean {
  if (record.goalId !== goal.id) return false;
  if (goal.period === "daily") {
    return record.dateStr === cycleKey;
  }
  return true;
}

function getGoalCompletionRewards(period: Goal["period"]): { xp: number; gold: number } {
  switch (period) {
    case "annually":
      return { xp: 200, gold: 100 };
    case "milestone":
      return { xp: 100, gold: 40 };
    case "monthly":
      return { xp: 75, gold: 30 };
    case "daily":
    default:
      return { xp: 25, gold: 10 };
  }
}

function buildAchievedRecord(
  goal: Goal,
  dateStrOverride?: string,
  rewards?: { xp: number; gold: number },
): AchievedGoalRecord {
  const dateStr = dateStrOverride || getGoalCycleDateKey(goal);
  const rewardValues = rewards || getGoalCompletionRewards(goal.period);
  return {
    id: `ach-${goal.id}-${dateStr}-${Date.now().toString(36)}`,
    goalId: goal.id,
    identityId: goal.identityId,
    title: goal.title,
    period: goal.period,
    targetMinutes: goal.targetMinutes,
    achievedMinutes:
      goal.period === "daily"
        ? Math.max(goal.currentMinutes, goal.targetMinutes || 0)
        : goal.currentMinutes,
    targetSessions: goal.targetSessions,
    achievedSessions:
      goal.period === "daily"
        ? Math.max(goal.currentSessions, goal.targetSessions || 0)
        : goal.currentSessions,
    targetValue: goal.targetValue,
    achievedValue: goal.currentValue,
    valueUnit: goal.valueUnit,
    achievementNote: goal.achievementNote,
    dateStr,
    completedAt: goal.completedAt || new Date().toISOString(),
    notes: goal.notes,
    xpBonusAwarded: rewardValues.xp,
    goldBonusAwarded: rewardValues.gold,
  };
}

function triggerGoalCelebration() {
  try {
    const { goalCelebrationEnabled } = useSettingsStore.getState();
    if (!goalCelebrationEnabled) return;
    soundFx.playLevelUp();
    confetti({
      particleCount: 65,
      spread: 70,
      origin: { y: 0.65 },
      colors: ["#00ff66", "#ffd700", "#00f0ff", "#ff0055"],
    });
  } catch {
    // ignore confetti failure in non-DOM envs
  }
}

function checkAllDailyGoalsCompletedBadge(goals: Goal[]) {
  const dailyGoals = goals.filter((g) => g.period === "daily");
  if (dailyGoals.length > 0 && dailyGoals.every((g) => g.completed)) {
    useGamifyStore.getState().unlockBadge("badge-identity-true");
  }
}

export const useGoalStore = create<GoalState>()(
  persist(
    (set, get) => ({
      identities: DEFAULT_IDENTITIES,
      goals: DEFAULT_GOALS,
      achievedGoals: [],
      rewardedGoalKeys: [],
      activeIdentityId: DEFAULT_IDENTITIES[0]?.id || "",
      activeGoalId: null,

      setActiveIdentityId: (id) => {
        soundFx.playClick();
        set({ activeIdentityId: id });
      },

      setActiveGoalId: (id) => {
        soundFx.playClick();
        if (id) {
          const targetGoal = get().goals.find((g) => g.id === id);
          if (targetGoal) {
            set({ activeGoalId: id, activeIdentityId: targetGoal.identityId });
            return;
          }
        }
        set({ activeGoalId: id });
      },

      getActiveGoal: () => {
        const { activeGoalId, goals } = get();
        if (!activeGoalId) return undefined;
        return goals.find((g) => g.id === activeGoalId);
      },

      addIdentity: (newId) => {
        soundFx.playCoin();
        const id = "id-" + Date.now();
        const created: Identity = {
          ...newId,
          id,
          createdAt: new Date().toISOString(),
        };
        set((state) => ({
          identities: [...state.identities, created],
          activeIdentityId: state.activeIdentityId || id,
        }));
      },

      updateIdentity: (id, updates) => {
        soundFx.playClick();
        set((state) => ({
          identities: state.identities.map((item) =>
            item.id === id ? { ...item, ...updates } : item,
          ),
        }));
      },

      deleteIdentity: (id) => {
        soundFx.playClick();
        set((state) => {
          const filtered = state.identities.filter((item) => item.id !== id);
          return {
            identities: filtered,
            activeIdentityId:
              state.activeIdentityId === id
                ? filtered[0]?.id || ""
                : state.activeIdentityId,
            goals: state.goals.filter((g) => g.identityId !== id),
          };
        });
      },

      addGoal: (goalData) => {
        soundFx.playCoin();
        const todayStr = getTodayDateString();
        const newGoal: Goal = {
          ...goalData,
          id: "goal-" + Date.now(),
          currentMinutes: 0,
          currentSessions: 0,
          completed: false,
          date: goalData.date || (goalData.period === "daily" ? todayStr : undefined),
          createdAt: new Date().toISOString(),
        };
        set((state) => ({
          goals: [...state.goals, newGoal],
        }));
      },

      updateGoal: (id, updates) => {
        soundFx.playClick();
        set((state) => {
          const nextGoals = state.goals.map((g) => {
            if (g.id !== id) return g;
            const updated = { ...g, ...updates };
            if (
              updates.targetMinutes !== undefined &&
              updates.completed === undefined &&
              updated.period === "daily" &&
              updated.targetMinutes > 0 &&
              updated.currentMinutes < updated.targetMinutes
            ) {
              updated.completed = false;
              updated.completedAt = undefined;
            }
            return updated;
          });

          const editedGoal = nextGoals.find((g) => g.id === id);
          let nextAchieved = state.achievedGoals;
          if (editedGoal) {
            const cycleKey = getGoalCycleDateKey(editedGoal);
            nextAchieved = state.achievedGoals.map((r) =>
              isMatchingArchiveRecord(r, editedGoal, cycleKey)
                ? {
                    ...r,
                    title: editedGoal.title,
                    identityId: editedGoal.identityId,
                    notes: editedGoal.notes,
                    targetValue: editedGoal.targetValue,
                    achievedValue: editedGoal.currentValue,
                    valueUnit: editedGoal.valueUnit,
                    achievementNote: editedGoal.achievementNote,
                  }
                : r,
            );
          }

          return {
            goals: nextGoals,
            achievedGoals: nextAchieved,
          };
        });
      },

      deleteGoal: (id) => {
        soundFx.playClick();
        set((state) => ({
          goals: state.goals.filter((g) => g.id !== id),
          activeGoalId: state.activeGoalId === id ? null : state.activeGoalId,
        }));
      },

      deleteAchievedGoalRecord: (recordId) => {
        soundFx.playClick();
        set((state) => ({
          achievedGoals: state.achievedGoals.filter((r) => r.id !== recordId),
        }));
      },

      clearAchievedGoalsHistory: () => {
        soundFx.playClick();
        set({ achievedGoals: [] });
      },

      completeGoalWithOutcome: (id, outcome) => {
        const target = get().goals.find((g) => g.id === id);
        if (!target) return;

        const nextCompleted = outcome.completed;
        const cycleKey = getGoalCycleDateKey(target);
        const rewardKey =
          target.period === "daily" ? `${target.id}:${cycleKey}` : target.id;
        const nowIso = new Date().toISOString();

        let shouldCelebrate = false;
        let bonusToAward: { xp: number; gold: number } | null = null;

        set((state) => {
          const nextGoals = state.goals.map((g) => {
            if (g.id !== id) return g;
            if (nextCompleted) {
              const resolvedValue =
                outcome.achievedValue !== undefined
                  ? outcome.achievedValue
                  : g.targetValue !== undefined
                    ? Math.max(g.currentValue || 0, g.targetValue)
                    : g.currentValue;
              return {
                ...g,
                completed: true,
                completedAt: g.completedAt || nowIso,
                currentValue: resolvedValue,
                achievementNote:
                  outcome.achievementNote !== undefined
                    ? outcome.achievementNote.trim() || undefined
                    : g.achievementNote,
                currentMinutes:
                  g.period === "daily" && g.targetMinutes > 0
                    ? Math.max(g.currentMinutes, g.targetMinutes)
                    : g.currentMinutes,
              };
            } else {
              return {
                ...g,
                completed: false,
                completedAt: undefined,
                currentValue:
                  outcome.achievedValue !== undefined
                    ? outcome.achievedValue
                    : g.currentValue,
                achievementNote:
                  outcome.achievementNote !== undefined
                    ? outcome.achievementNote.trim() || undefined
                    : g.achievementNote,
                currentMinutes:
                  g.period === "daily" &&
                  g.targetMinutes > 0 &&
                  g.currentMinutes >= g.targetMinutes
                    ? Math.max(0, g.targetMinutes - 1)
                    : g.currentMinutes,
              };
            }
          });

          let nextAchieved = [...state.achievedGoals];
          const nextRewardKeys = [...state.rewardedGoalKeys];

          if (nextCompleted) {
            const completedGoal = nextGoals.find((g) => g.id === id)!;
            const existingIdx = nextAchieved.findIndex((r) =>
              isMatchingArchiveRecord(r, completedGoal, cycleKey),
            );
            const alreadyRewarded = nextRewardKeys.includes(rewardKey);
            const rewards = getGoalCompletionRewards(completedGoal.period);

            if (!alreadyRewarded) {
              nextRewardKeys.push(rewardKey);
              bonusToAward = rewards;
              shouldCelebrate = true;
            }

            const newRecord = buildAchievedRecord(
              completedGoal,
              cycleKey,
              alreadyRewarded ? { xp: 0, gold: 0 } : rewards,
            );

            if (existingIdx >= 0) {
              nextAchieved[existingIdx] = {
                ...nextAchieved[existingIdx],
                title: newRecord.title,
                achievedMinutes: newRecord.achievedMinutes,
                achievedSessions: newRecord.achievedSessions,
                targetValue: newRecord.targetValue,
                achievedValue: newRecord.achievedValue,
                valueUnit: newRecord.valueUnit,
                achievementNote: newRecord.achievementNote,
              };
            } else {
              nextAchieved = [newRecord, ...nextAchieved];
            }
          } else {
            nextAchieved = nextAchieved.filter(
              (r) => !isMatchingArchiveRecord(r, target, cycleKey),
            );
          }

          return {
            goals: nextGoals,
            achievedGoals: nextAchieved,
            rewardedGoalKeys: nextRewardKeys,
            activeGoalId:
              nextCompleted && state.activeGoalId === id ? null : state.activeGoalId,
          };
        });

        if (bonusToAward) {
          useGamifyStore
            .getState()
            .addXpAndGold(
              (bonusToAward as { xp: number; gold: number }).xp,
              (bonusToAward as { xp: number; gold: number }).gold,
            );
        }

        if (shouldCelebrate) {
          triggerGoalCelebration();
        } else {
          soundFx.playClick();
        }

        if (nextCompleted) {
          checkAllDailyGoalsCompletedBadge(get().goals);
        }
      },

      toggleGoalComplete: (id) => {
        const target = get().goals.find((g) => g.id === id);
        if (!target) return;

        const isCurrentlyCompleted =
          target.completed ||
          (target.period === "daily" &&
            target.targetMinutes > 0 &&
            target.currentMinutes >= target.targetMinutes);

        get().completeGoalWithOutcome(id, {
          completed: !isCurrentlyCompleted,
          achievedValue:
            !isCurrentlyCompleted && target.targetValue !== undefined
              ? Math.max(target.currentValue || 0, target.targetValue)
              : target.currentValue,
        });
      },

      recordSessionProgress: (_identityId, durationMinutes, specificGoalId) => {
        const todayStr = getTodayDateString();
        const nowIso = new Date().toISOString();
        const newlyCompletedGoals: Goal[] = [];

        set((state) => {
          const nextGoals = state.goals.map((goal) => {
            if (!specificGoalId || goal.id !== specificGoalId) return goal;

            const nextMinutes = goal.currentMinutes + durationMinutes;
            const nextSessions = goal.currentSessions + 1;

            // Non-daily goals (milestone/monthly/annually) accumulate prep hours without auto-completing
            if (goal.period !== "daily") {
              return {
                ...goal,
                currentMinutes: nextMinutes,
                currentSessions: nextSessions,
              };
            }

            const wasCompleted = goal.completed;
            const targetMins = goal.targetMinutes || 60;

            const completed =
              targetMins > 0
                ? nextMinutes >= targetMins
                : goal.targetSessions
                ? nextSessions >= goal.targetSessions
                : false;

            const isNowCompleted = completed || wasCompleted;
            const updatedGoal: Goal = {
              ...goal,
              date: todayStr,
              currentMinutes: nextMinutes,
              currentSessions: nextSessions,
              completed: isNowCompleted,
              completedAt: isNowCompleted ? goal.completedAt || nowIso : undefined,
            };

            if (!wasCompleted && isNowCompleted) {
              newlyCompletedGoals.push(updatedGoal);
            }

            return updatedGoal;
          });

          let nextAchieved = [...state.achievedGoals];
          const nextRewardKeys = [...state.rewardedGoalKeys];
          let xpSum = 0;
          let goldSum = 0;

          newlyCompletedGoals.forEach((g) => {
            const rewardKey = `${g.id}:${todayStr}`;
            const alreadyRewarded = nextRewardKeys.includes(rewardKey);
            const rewards = getGoalCompletionRewards(g.period);

            if (!alreadyRewarded) {
              nextRewardKeys.push(rewardKey);
              xpSum += rewards.xp;
              goldSum += rewards.gold;
            }

            const alreadyInArchive = nextAchieved.some(
              (r) => r.goalId === g.id && r.dateStr === todayStr,
            );
            if (!alreadyInArchive) {
              nextAchieved = [
                buildAchievedRecord(g, todayStr, alreadyRewarded ? { xp: 0, gold: 0 } : rewards),
                ...nextAchieved,
              ];
            } else {
              nextAchieved = nextAchieved.map((r) =>
                r.goalId === g.id && r.dateStr === todayStr
                  ? {
                      ...r,
                      achievedMinutes: Math.max(r.achievedMinutes, g.currentMinutes),
                      achievedSessions: Math.max(r.achievedSessions, g.currentSessions),
                    }
                  : r,
              );
            }
          });

          if (xpSum > 0 || goldSum > 0) {
            setTimeout(() => {
              useGamifyStore.getState().addXpAndGold(xpSum, goldSum);
              triggerGoalCelebration();
            }, 400);
          }

          return {
            goals: nextGoals,
            achievedGoals: nextAchieved,
            rewardedGoalKeys: nextRewardKeys,
          };
        });

        if (newlyCompletedGoals.length > 0) {
          checkAllDailyGoalsCompletedBadge(get().goals);
        }
      },

      syncDailyGoalsWithSessions: () => {
        const todayStr = getTodayDateString();
        const { goals, achievedGoals } = get();
        const statsSessions = useStatsStore.getState().sessions;
        const todayFocusSessions = statsSessions.filter((s) => {
          const dStr = s.timestamp ? getEffectiveDateString(s.timestamp) : s.dateStr;
          return dStr === todayStr && s.mode === "focus";
        });

        const dailyGoals = goals.filter((g) => g.period === "daily");
        if (dailyGoals.length === 0) return;

        let changed = false;
        const nowIso = new Date().toISOString();
        const extraAchieved: AchievedGoalRecord[] = [];

        const updatedGoals = goals.map((goal) => {
          if (goal.period !== "daily") return goal;

          const matchingSessions = todayFocusSessions.filter((s) => {
            if (s.goalId) return s.goalId === goal.id;
            if (dailyGoals.length === 1) return true;
            return s.identityId === goal.identityId;
          });

          const sessionMinutes = matchingSessions.reduce(
            (acc, s) => acc + s.durationMinutes,
            0,
          );
          const sessionCount = matchingSessions.length;

          const effectiveMinutes = Math.max(goal.currentMinutes, sessionMinutes);
          const effectiveSessions = Math.max(goal.currentSessions, sessionCount);
          const isCompleted =
            goal.completed ||
            (goal.targetMinutes > 0 && effectiveMinutes >= goal.targetMinutes) ||
            (goal.targetSessions > 0 && effectiveSessions >= goal.targetSessions);

          if (isCompleted) {
            const exists =
              achievedGoals.some((r) => r.goalId === goal.id && r.dateStr === todayStr) ||
              extraAchieved.some((r) => r.goalId === goal.id && r.dateStr === todayStr);
            if (!exists) {
              extraAchieved.push(
                buildAchievedRecord(
                  {
                    ...goal,
                    currentMinutes: effectiveMinutes,
                    currentSessions: effectiveSessions,
                    completed: true,
                    completedAt: goal.completedAt || nowIso,
                  },
                  todayStr,
                ),
              );
            }
          }

          if (
            effectiveMinutes !== goal.currentMinutes ||
            effectiveSessions !== goal.currentSessions ||
            isCompleted !== goal.completed ||
            goal.date !== todayStr
          ) {
            changed = true;
            return {
              ...goal,
              currentMinutes: effectiveMinutes,
              currentSessions: effectiveSessions,
              completed: isCompleted,
              completedAt: isCompleted ? goal.completedAt || nowIso : undefined,
              date: todayStr,
            };
          }
          return goal;
        });

        if (changed || extraAchieved.length > 0) {
          set((state) => ({
            goals: updatedGoals,
            achievedGoals:
              extraAchieved.length > 0
                ? [...extraAchieved, ...state.achievedGoals]
                : state.achievedGoals,
          }));
        }
      },

      checkAndRolloverDailyGoals: () => {
        const todayStr = getTodayDateString();
        const { goals, achievedGoals } = get();

        let changed = false;
        const archivedBeforeReset: AchievedGoalRecord[] = [];

        const updatedGoals = goals.map((goal) => {
          if (goal.period === "daily") {
            if (!goal.date) {
              changed = true;
              return {
                ...goal,
                date: todayStr,
              };
            }
            if (goal.date < todayStr) {
              changed = true;
              const wasAchieved =
                goal.completed ||
                (goal.targetMinutes > 0 && goal.currentMinutes >= goal.targetMinutes);

              if (wasAchieved) {
                const exists =
                  achievedGoals.some((r) => r.goalId === goal.id && r.dateStr === goal.date) ||
                  archivedBeforeReset.some((r) => r.goalId === goal.id && r.dateStr === goal.date);
                if (!exists) {
                  archivedBeforeReset.push(buildAchievedRecord(goal, goal.date));
                }
              }

              return {
                ...goal,
                currentMinutes: 0,
                currentSessions: 0,
                completed: false,
                completedAt: undefined,
                date: todayStr,
              };
            }
            if (goal.date > todayStr) {
              changed = true;
              return {
                ...goal,
                date: todayStr,
              };
            }
          }
          return goal;
        });

        if (changed || archivedBeforeReset.length > 0) {
          set((state) => ({
            goals: updatedGoals,
            achievedGoals:
              archivedBeforeReset.length > 0
                ? [...archivedBeforeReset, ...state.achievedGoals]
                : state.achievedGoals,
          }));
        }

        get().syncDailyGoalsWithSessions();
      },

      resetDailyGoalsToToday: () => {
        soundFx.playClick();
        const todayStr = getTodayDateString();
        set((state) => ({
          goals: state.goals.map((g) => {
            if (g.period === "daily") {
              return {
                ...g,
                currentMinutes: 0,
                currentSessions: 0,
                completed: false,
                completedAt: undefined,
                date: todayStr,
              };
            }
            return g;
          }),
        }));
      },

      resetSingleGoalProgress: (goalId: string) => {
        soundFx.playClick();
        const todayStr = getTodayDateString();
        set((state) => ({
          goals: state.goals.map((g) => {
            if (g.id === goalId) {
              return {
                ...g,
                currentMinutes: 0,
                currentSessions: 0,
                completed: false,
                completedAt: undefined,
                date: g.period === "daily" ? todayStr : g.date,
              };
            }
            return g;
          }),
        }));
      },

      addSubTask: (goalId: string, title: string) => {
        if (!title.trim()) return;
        soundFx.playClick();
        const newSubtask: SubTask = {
          id: "sub-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6),
          title: title.trim(),
          completed: false,
          createdAt: Date.now(),
        };
        set((state) => ({
          goals: state.goals.map((g) =>
            g.id === goalId
              ? { ...g, subtasks: [...(g.subtasks || []), newSubtask] }
              : g,
          ),
        }));
      },

      toggleSubTask: (goalId: string, subtaskId: string) => {
        let isNowCompleted = false;
        set((state) => ({
          goals: state.goals.map((g) => {
            if (g.id !== goalId) return g;
            const updated = (g.subtasks || []).map((s) => {
              if (s.id === subtaskId) {
                isNowCompleted = !s.completed;
                return { ...s, completed: isNowCompleted };
              }
              return s;
            });
            return { ...g, subtasks: updated };
          }),
        }));

        if (isNowCompleted) {
          soundFx.playCoin();
          useGamifyStore.getState().addXpAndGold(5, 1);
        } else {
          soundFx.playClick();
        }
      },

      deleteSubTask: (goalId: string, subtaskId: string) => {
        soundFx.playClick();
        set((state) => ({
          goals: state.goals.map((g) =>
            g.id === goalId
              ? {
                  ...g,
                  subtasks: (g.subtasks || []).filter((s) => s.id !== subtaskId),
                }
              : g,
          ),
        }));
      },
    }),
    {
      name: "pixel-pomodoro-goals",
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        if (!Array.isArray(state.achievedGoals)) {
          state.achievedGoals = [];
        }
        if (!Array.isArray(state.rewardedGoalKeys)) {
          state.rewardedGoalKeys = [];
        }

        state.checkAndRolloverDailyGoals();
        state.syncDailyGoalsWithSessions();

        const backfilled: AchievedGoalRecord[] = [];
        state.goals = state.goals.map((g) => {
          if (
            g.period === "daily" &&
            g.targetMinutes > 0 &&
            g.currentMinutes < g.targetMinutes &&
            g.completed
          ) {
            return { ...g, completed: false, completedAt: undefined };
          }
          if (g.completed) {
            const cycleKey = getGoalCycleDateKey(g);
            const exists =
              state.achievedGoals.some((r) => isMatchingArchiveRecord(r, g, cycleKey)) ||
              backfilled.some((r) => isMatchingArchiveRecord(r, g, cycleKey));
            if (!exists) {
              backfilled.push(buildAchievedRecord(g, cycleKey));
            }
          }
          return g;
        });

        if (backfilled.length > 0) {
          state.achievedGoals = [...backfilled, ...state.achievedGoals];
        }
      },
    },
  ),
);
