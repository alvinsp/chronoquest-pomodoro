import {
  Award,
  CheckCircle,
  Clock,
  Plus,
  Target,
  Trash2,
  Zap,
  Pencil,
  Trophy,
  Coins,
  Sparkles,
  Calendar,
} from "lucide-react";
import React, { useState, useEffect } from "react";
import { useGoalStore } from "../../store/useGoalStore";
import { useTimerStore } from "../../store/useTimerStore";
import { useSettingsStore } from "../../store/useSettingsStore";
import type { Goal, GoalPeriod } from "../../types/goal";
import {
  formatCutoffHour,
  formatDatePretty,
  formatMinutes,
  getTodayDateString,
} from "../../utils/formatters";
import { PixelButton } from "../ui/PixelButton";
import { PixelProgress } from "../ui/PixelProgress";
import { AddGoalModal } from "./AddGoalModal";
import { CompleteGoalModal } from "./CompleteGoalModal";

type GoalTab = GoalPeriod | "achieved";
type StatusFilter = "all" | "active" | "completed";

export const GoalSection: React.FC = () => {
  const {
    goals,
    achievedGoals,
    identities,
    activeGoalId,
    setActiveGoalId,
    toggleGoalComplete,
    deleteGoal,
    deleteAchievedGoalRecord,
    clearAchievedGoalsHistory,
    checkAndRolloverDailyGoals,
  } = useGoalStore();
  const { setTaskTitle, setActiveIdentityId: setTimerIdentityId } =
    useTimerStore();
  const dailyCutoffHour = useSettingsStore((s) => s.dailyCutoffHour);

  const [selectedTab, setSelectedTab] = useState<GoalTab>("daily");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [archivePeriodFilter, setArchivePeriodFilter] = useState<"all" | GoalPeriod>("all");
  const [archiveIdentityFilter, setArchiveIdentityFilter] = useState<string>("all");
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [completingGoal, setCompletingGoal] = useState<Goal | null>(null);

  useEffect(() => {
    checkAndRolloverDailyGoals();
  }, [checkAndRolloverDailyGoals]);

  const getIdentity = (id: string) => identities.find((i) => i.id === id);

  const isGoalDone = (goal: Goal) =>
    goal.completed ||
    (goal.period === "daily" &&
      goal.targetMinutes > 0 &&
      goal.currentMinutes >= goal.targetMinutes);

  const periodGoals =
    selectedTab === "achieved"
      ? []
      : goals.filter((g) => g.period === selectedTab);

  const filteredGoals = periodGoals.filter((g) => {
    const done = isGoalDone(g);
    if (statusFilter === "active") return !done;
    if (statusFilter === "completed") return done;
    return true;
  });

  const periodCompletedCount = periodGoals.filter(isGoalDone).length;
  const periodActiveCount = periodGoals.length - periodCompletedCount;

  const filteredAchieved = achievedGoals.filter((rec) => {
    if (archivePeriodFilter !== "all" && rec.period !== archivePeriodFilter) {
      return false;
    }
    if (
      archiveIdentityFilter !== "all" &&
      rec.identityId !== archiveIdentityFilter
    ) {
      return false;
    }
    return true;
  });

  const totalAchievedMinutes = achievedGoals.reduce(
    (sum, rec) => sum + (rec.achievedMinutes || 0),
    0,
  );
  const dailyAchievedCount = achievedGoals.filter((r) => r.period === "daily").length;
  const milestoneAchievedCount = achievedGoals.filter(
    (r) =>
      r.period === "milestone" ||
      r.period === "monthly" ||
      r.period === "annually",
  ).length;

  const handleActivateGoal = (g: Goal) => {
    setActiveGoalId(g.id);
    setTaskTitle(g.title);
    setTimerIdentityId(g.identityId);
  };

  const getDeadlineBadge = (deadlineDate?: string) => {
    if (!deadlineDate) return null;
    const todayStr = getTodayDateString();
    const tToday = new Date(todayStr + "T00:00:00").getTime();
    const tDeadline = new Date(deadlineDate + "T00:00:00").getTime();
    const diffDays = Math.round((tDeadline - tToday) / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
      return {
        label: `🔥 HARI INI (${formatDatePretty(deadlineDate)})`,
        cls: "bg-[#38141c] text-[#ff4d79] border-[#ff0055]",
      };
    }
    if (diffDays > 0) {
      return {
        label: `⏳ H-${diffDays} (${formatDatePretty(deadlineDate)})`,
        cls: "bg-[#1a162b] text-[#00f0ff] border-[#00f0ff]/50",
      };
    }
    return {
      label: `📅 Lewat H+${Math.abs(diffDays)} (${formatDatePretty(deadlineDate)})`,
      cls: "bg-[#261a10] text-[#ffd700] border-[#ffd700]/50",
    };
  };

  const getPeriodLabel = (period: GoalPeriod) => {
    switch (period) {
      case "daily":
        return "Harian";
      case "milestone":
        return "Ujian / Khusus";
      case "monthly":
        return "Bulanan";
      case "annually":
        return "Tahunan";
    }
  };

  const formatArchiveCycleLabel = (period: GoalPeriod, dateStr: string) => {
    if (period === "daily" || period === "milestone") {
      return formatDatePretty(dateStr);
    }
    if (period === "monthly") {
      const [y, m] = dateStr.split("-");
      const monthNames = [
        "Jan",
        "Feb",
        "Mar",
        "Apr",
        "Mei",
        "Jun",
        "Jul",
        "Agu",
        "Sep",
        "Okt",
        "Nov",
        "Des",
      ];
      const idx = parseInt(m || "1", 10) - 1;
      return `Bulan ${monthNames[idx] || m} ${y}`;
    }
    return `Tahun ${dateStr}`;
  };

  return (
    <div className="space-y-4">
      {/* Header & Tabs */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-2 border-b-2 border-[#2b2545]">
        <div className="flex flex-wrap items-center gap-2">
          {(["daily", "milestone", "monthly", "annually"] as const).map((period) => (
            <button
              key={period}
              onClick={() => setSelectedTab(period)}
              className={`px-3 py-1.5 font-silkscreen text-xs uppercase cursor-pointer border-2 transition-all ${
                selectedTab === period
                  ? "bg-[#00f0ff] text-black border-black font-bold shadow-[2px_2px_0px_#000]"
                  : "bg-[#151224] text-[#9f97ba] border-[#2f274a] hover:text-white"
              }`}
            >
              {period === "daily"
                ? `📅 Harian (Reset ${formatCutoffHour(dailyCutoffHour)})`
                : period === "milestone"
                  ? "🎯 Target / Ujian"
                  : period === "monthly"
                    ? "🌙 Bulanan"
                    : "🌟 Tahunan"}
            </button>
          ))}

          {/* Achieved Goals Tab */}
          <button
            onClick={() => setSelectedTab("achieved")}
            className={`px-3 py-1.5 font-silkscreen text-xs uppercase cursor-pointer border-2 transition-all flex items-center gap-1.5 ${
              selectedTab === "achieved"
                ? "bg-[#ffd700] text-black border-black font-bold shadow-[2px_2px_0px_#000]"
                : "bg-[#1d1810] text-[#ffd700] border-[#594917] hover:border-[#ffd700]"
            }`}
          >
            <Trophy size={13} />
            <span>Sudah Dicapai ({achievedGoals.length})</span>
          </button>
        </div>

        <PixelButton
          variant="primary"
          size="sm"
          onClick={() => {
            setEditingGoal(null);
            setIsAddOpen(true);
          }}
        >
          <Plus size={14} />
          <span>Tambah Target</span>
        </PixelButton>
      </div>

      {/* Status Filter Bar for Daily/Milestone/Monthly/Annual tabs */}
      {selectedTab !== "achieved" && periodGoals.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-silkscreen">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[#8e85aa] mr-1">Status:</span>
            <button
              type="button"
              onClick={() => setStatusFilter("all")}
              className={`px-2.5 py-1 border cursor-pointer ${
                statusFilter === "all"
                  ? "bg-[#282146] text-[#00f0ff] border-[#00f0ff]"
                  : "bg-[#151224] text-[#9f97ba] border-[#2f274a]"
              }`}
            >
              Semua ({periodGoals.length})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter("active")}
              className={`px-2.5 py-1 border cursor-pointer ${
                statusFilter === "active"
                  ? "bg-[#282146] text-[#ffd700] border-[#ffd700]"
                  : "bg-[#151224] text-[#9f97ba] border-[#2f274a]"
              }`}
            >
              Dalam Progres ({periodActiveCount})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter("completed")}
              className={`px-2.5 py-1 border cursor-pointer flex items-center gap-1 ${
                statusFilter === "completed"
                  ? "bg-[#0c2918] text-[#00ff66] border-[#00ff66]"
                  : "bg-[#151224] text-[#9f97ba] border-[#2f274a]"
              }`}
            >
              <Trophy size={11} />
              <span>Sudah Dicapai ({periodCompletedCount})</span>
            </button>
          </div>
        </div>
      )}

      {/* TAB: ACHIEVED GOALS HALL OF VICTORIES */}
      {selectedTab === "achieved" ? (
        <div className="space-y-4">
          {/* Summary Stats Banner */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3.5 bg-[#1a160c] border-2 border-[#ffd700]/70 shadow-[2px_2px_0px_#000]">
              <div className="text-[10px] font-pixel text-[#ffd700] flex items-center gap-1.5">
                <Trophy size={13} /> TOTAL GOAL TERCAPAI
              </div>
              <div className="font-pixel text-xl text-white mt-1.5">
                {achievedGoals.length}
              </div>
              <p className="text-[11px] font-silkscreen text-[#b8aa7a] mt-0.5">
                Tercatat permanen meski reset harian
              </p>
            </div>

            <div className="p-3.5 bg-[#102119] border-2 border-[#00ff66]/70 shadow-[2px_2px_0px_#000]">
              <div className="text-[10px] font-pixel text-[#00ff66] flex items-center gap-1.5">
                <Clock size={13} /> FOKUS DARI GOAL TERCAPAI
              </div>
              <div className="font-pixel text-xl text-white mt-1.5">
                {formatMinutes(totalAchievedMinutes)}
              </div>
              <p className="text-[11px] font-silkscreen text-[#8cd4ab] mt-0.5">
                {dailyAchievedCount} target harian diselesaikan
              </p>
            </div>

            <div className="p-3.5 bg-[#171229] border-2 border-[#00f0ff]/70 shadow-[2px_2px_0px_#000]">
              <div className="text-[10px] font-pixel text-[#00f0ff] flex items-center gap-1.5">
                <Award size={13} /> UJIAN & MILESTONE
              </div>
              <div className="font-pixel text-xl text-white mt-1.5">
                {milestoneAchievedCount}
              </div>
              <p className="text-[11px] font-silkscreen text-[#93c9d1] mt-0.5">
                Target ujian, bulanan & tahunan ditaklukkan
              </p>
            </div>
          </div>

          {/* Archive Filters */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 bg-[#120f20] border-2 border-[#2b2545]">
            <div className="flex flex-wrap items-center gap-1.5 text-xs font-silkscreen">
              <span className="text-[#8e85aa] mr-1">Periode:</span>
              {(["all", "daily", "milestone", "monthly", "annually"] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setArchivePeriodFilter(p)}
                  className={`px-2.5 py-1 border cursor-pointer ${
                    archivePeriodFilter === p
                      ? "bg-[#ffd700] text-black border-black font-bold"
                      : "bg-[#181528] text-[#9f97ba] border-[#362f54]"
                  }`}
                >
                  {p === "all" ? "Semua" : getPeriodLabel(p)}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <select
                value={archiveIdentityFilter}
                onChange={(e) => setArchiveIdentityFilter(e.target.value)}
                className="bg-[#181528] border border-[#3b335c] px-2.5 py-1 text-xs font-silkscreen text-[#00f0ff] outline-none cursor-pointer"
              >
                <option value="all">Semua Identitas</option>
                {identities.map((id) => (
                  <option key={id.id} value={id.id}>
                    {id.name}
                  </option>
                ))}
              </select>

              {achievedGoals.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    if (
                      window.confirm(
                        "Hapus semua catatan riwayat goal yang sudah dicapai?",
                      )
                    ) {
                      clearAchievedGoalsHistory();
                    }
                  }}
                  className="px-2 py-1 text-[11px] font-silkscreen text-[#ff4d79] border border-[#ff4d79]/40 hover:bg-[#ff0055] hover:text-white cursor-pointer"
                  title="Bersihkan seluruh arsip pencapaian"
                >
                  Bersihkan
                </button>
              )}
            </div>
          </div>

          {/* Archive Cards */}
          {filteredAchieved.length === 0 ? (
            <div className="p-8 text-center bg-[#151224] border-2 border-dashed border-[#4d411c] space-y-2">
              <Trophy size={32} className="text-[#ffd700] mx-auto opacity-80" />
              <p className="text-sm font-silkscreen text-[#ffd700]">
                Hall of Victories masih kosong.
              </p>
              <p className="text-xs text-[#9f97ba] max-w-md mx-auto">
                Selesaikan target harian atau tandai goal ujian / milestone sebagai selesai untuk mengabadikan kemenanganmu di sini beserta bonus XP & Gold!
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredAchieved.map((record) => {
                const identity = getIdentity(record.identityId);
                return (
                  <div
                    key={record.id}
                    className="p-4 bg-[#14201a] border-2 border-[#00ff66]/80 shadow-[3px_3px_0px_#000] flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[9px] font-pixel bg-[#ffd700] text-black border border-black font-bold">
                            <Trophy size={10} /> TERCAPAI
                          </span>

                          <span className="px-2 py-0.5 text-[10px] font-silkscreen bg-[#120f20] text-[#00f0ff] border border-[#00f0ff]/40 uppercase">
                            {getPeriodLabel(record.period)}
                          </span>

                          {identity && (
                            <span
                              className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-pixel border"
                              style={{
                                backgroundColor: `${identity.color}22`,
                                color: identity.color,
                                borderColor: identity.color,
                              }}
                            >
                              <span
                                className="w-1.5 h-1.5 inline-block"
                                style={{ backgroundColor: identity.color }}
                              />
                              {identity.name}
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => deleteAchievedGoalRecord(record.id)}
                          className="p-1 text-[#6c8a79] hover:text-[#ff3b30] cursor-pointer"
                          title="Hapus catatan arsip ini"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>

                      <h4 className="font-silkscreen text-xs sm:text-sm font-bold text-[#e6fff0] leading-snug">
                        {record.title}
                      </h4>

                      {/* Achieved Score / Metric Outcome */}
                      {record.achievedValue !== undefined && (
                        <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#0a291a] border border-[#00ff66] text-xs font-pixel text-[#00ff66]">
                          <Award size={12} />
                          <span>
                            HASIL: {record.achievedValue}
                            {record.targetValue !== undefined ? ` / ${record.targetValue}` : ""}{" "}
                            {record.valueUnit || ""}
                          </span>
                        </div>
                      )}

                      {(record.achievementNote || record.notes) && (
                        <p className="text-xs text-[#9ac2ac] mt-2 bg-[#0e1712] p-2 border border-[#233d2e]">
                          {record.achievementNote || record.notes}
                        </p>
                      )}
                    </div>

                    <div className="pt-2 border-t border-[#233d2e] flex flex-wrap items-center justify-between gap-2 text-[11px] font-silkscreen">
                      <span className="text-[#9f97ba] flex items-center gap-1">
                        <Calendar size={12} className="text-[#00ff66]" />
                        {formatArchiveCycleLabel(record.period, record.dateStr)}
                      </span>

                      <div className="flex items-center gap-2">
                        {record.achievedMinutes > 0 && (
                          <span className="text-[#00f0ff]">
                            {formatMinutes(record.achievedMinutes)} ({record.achievedSessions} sesi)
                          </span>
                        )}

                        {(record.xpBonusAwarded > 0 || record.goldBonusAwarded > 0) && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-[#241b05] border border-[#ffd700]/60 text-[#ffd700] text-[10px] font-pixel">
                            <Sparkles size={9} />+{record.xpBonusAwarded} XP •{" "}
                            <Coins size={9} />+{record.goldBonusAwarded}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : filteredGoals.length === 0 ? (
        <div className="p-8 text-center bg-[#151224] border-2 border-dashed border-[#362f54] space-y-2">
          <p className="text-sm font-silkscreen text-[#9f97ba]">
            {statusFilter === "completed"
              ? "Belum ada target yang sudah dicapai di kategori ini."
              : statusFilter === "active"
                ? "Semua target di kategori ini sudah tercapai! 🎉"
                : selectedTab === "milestone"
                  ? "Belum ada Target / Ujian khusus (contoh: Dapatkan Skor Ujian 100)."
                  : "Belum ada target untuk periode ini."}
          </p>
          <p className="text-xs text-[#6e658b] mt-1">
            {statusFilter === "all"
              ? 'Klik tombol "+ Tambah Target" untuk membuat goal barumu!'
              : "Cek tab filter lain atau tab Sudah Dicapai untuk melihat riwayat kemenanganmu."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredGoals.map((goal) => {
            const identity = getIdentity(goal.identityId);
            const isDaily = goal.period === "daily";
            const isCompleted = isGoalDone(goal);
            const isActive = goal.id === activeGoalId;
            const percent =
              isDaily && goal.targetMinutes > 0
                ? Math.min(
                    100,
                    Math.round(
                      (goal.currentMinutes / goal.targetMinutes) * 100,
                    ),
                  )
                : 0;
            const metricPercent =
              !isDaily && goal.targetValue && goal.targetValue > 0
                ? Math.min(
                    100,
                    Math.round(((goal.currentValue || 0) / goal.targetValue) * 100),
                  )
                : isCompleted
                  ? 100
                  : 0;
            const deadlineBadge = !isDaily && !isCompleted ? getDeadlineBadge(goal.deadlineDate) : null;

            return (
              <div
                key={goal.id}
                className={`p-4 border-2 flex flex-col justify-between transition-all ${
                  isActive
                    ? "bg-[#0f2129] border-[#00f0ff] shadow-[0_0_12px_rgba(0,240,255,0.25)]"
                    : isCompleted
                      ? "bg-[#16241c] border-[#00ff66] shadow-[2px_2px_0px_#000]"
                      : "bg-[#181528] border-[#362f54] hover:border-[#4f4476]"
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                        {identity && (
                          <span
                            className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-pixel border border-black"
                            style={{
                              backgroundColor: `${identity.color}22`,
                              color: identity.color,
                              borderColor: identity.color,
                            }}
                          >
                            <span
                              className="w-1.5 h-1.5 inline-block"
                              style={{ backgroundColor: identity.color }}
                            />
                            {identity.name}
                          </span>
                        )}

                        {isCompleted && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[9px] font-pixel bg-[#00ff66] text-black border border-black font-bold">
                            <Trophy size={9} /> SUDAH DICAPAI
                          </span>
                        )}

                        {deadlineBadge && (
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-silkscreen border ${deadlineBadge.cls}`}
                          >
                            {deadlineBadge.label}
                          </span>
                        )}

                        {/* Active Goal Badge */}
                        {isActive && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[9px] font-pixel bg-[#00f0ff] text-black border border-black font-bold">
                            <Zap size={9} /> GOAL AKTIF TIMER
                          </span>
                        )}
                      </div>

                      <h4
                        className={`font-silkscreen text-xs sm:text-sm font-bold leading-snug ${
                          isCompleted
                            ? "line-through text-[#9f97ba]"
                            : "text-[#f0edf6]"
                        }`}
                      >
                        {goal.title}
                      </h4>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => setEditingGoal(goal)}
                        className="p-1 bg-[#0f0d1a] text-[#71688d] hover:text-[#00f0ff] border border-[#3b335c] hover:border-[#00f0ff] cursor-pointer transition-colors"
                        title="Edit & setting goal ini"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          isDaily ? toggleGoalComplete(goal.id) : setCompletingGoal(goal)
                        }
                        className={`p-1 border cursor-pointer transition-all ${
                          isCompleted
                            ? "bg-[#00ff66] text-black border-black"
                            : "bg-[#0f0d1a] text-[#71688d] border-[#3b335c] hover:border-[#00ff66]"
                        }`}
                        title={
                          isCompleted
                            ? "Atur status selesai / hasil"
                            : "Tandai selesai / atur hasil akhir"
                        }
                      >
                        <CheckCircle size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteGoal(goal.id)}
                        className="p-1 text-[#6c638a] hover:text-[#ff3b30] cursor-pointer"
                        title="Hapus goal"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  {goal.notes && (
                    <p className="text-xs text-[#a097bd] mb-3 leading-snug bg-[#120f20] p-2 border border-[#2b2545]">
                      {goal.notes}
                    </p>
                  )}

                  {/* Progress info for Daily vs Non-Daily (Exam/Milestone/Monthly/Annual) */}
                  {isDaily ? (
                    <div className="space-y-1.5 mt-3">
                      <div className="flex justify-between items-center text-xs font-silkscreen text-[#b5aecd]">
                        <span className="flex items-center gap-1">
                          <Clock size={12} className="text-[#00f0ff]" />
                          {formatMinutes(goal.currentMinutes)} /{" "}
                          {formatMinutes(goal.targetMinutes)}
                        </span>
                        <span className="text-[#ffd700] font-pixel text-[11px]">
                          {percent}%
                        </span>
                      </div>

                      <PixelProgress
                        value={goal.currentMinutes}
                        max={goal.targetMinutes}
                        size="sm"
                        variant={
                          isActive ? "neon" : isCompleted ? "success" : "xp"
                        }
                      />

                      <div className="flex justify-between items-center text-[11px] font-silkscreen text-[#7d759b] pt-1">
                        <span>
                          Sesi: {goal.currentSessions} / {goal.targetSessions}{" "}
                          sesi
                        </span>
                        {isCompleted && (
                          <span className="text-[#00ff66] font-pixel text-[10px] flex items-center gap-1">
                            <Award size={11} /> TARGET TERCAPAI!
                          </span>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="mt-3 space-y-2">
                      {/* Optional numeric target progress (e.g., Skor Ujian 100) */}
                      {goal.targetValue !== undefined && goal.targetValue > 0 && (
                        <div className="p-2.5 bg-[#120f20] border border-[#2b2545] space-y-1.5">
                          <div className="flex justify-between items-center text-xs font-silkscreen">
                            <span className="text-[#ffd700] font-bold flex items-center gap-1">
                              <Target size={12} />
                              Target: {goal.currentValue ?? 0} / {goal.targetValue} {goal.valueUnit || ""}
                            </span>
                            <span className="font-pixel text-[10px] text-[#00f0ff]">
                              {metricPercent}%
                            </span>
                          </div>
                          <PixelProgress
                            value={isCompleted ? goal.targetValue : goal.currentValue || 0}
                            max={goal.targetValue}
                            size="sm"
                            variant={isCompleted ? "success" : "xp"}
                          />
                        </div>
                      )}

                      {/* Status & accumulated preparation hours */}
                      <div className="p-2.5 bg-[#120f20] border border-[#2b2545] flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="text-[10px] font-pixel text-[#8d84aa] uppercase block">
                            STATUS ({getPeriodLabel(goal.period).toUpperCase()}):
                          </span>
                          <span
                            className={`text-xs font-silkscreen font-bold ${
                              isCompleted ? "text-[#00ff66]" : "text-[#ffd700]"
                            }`}
                          >
                            {isCompleted
                              ? `✓ SELESAI${goal.completedAt ? ` (${formatDatePretty(goal.completedAt.split("T")[0])})` : ""}`
                              : "DALAM PERJALANAN"}
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="text-[10px] font-pixel text-[#8d84aa] block">
                            FOKUS PERSIAPAN:
                          </span>
                          <span className="text-xs font-silkscreen text-[#00f0ff]">
                            {formatMinutes(goal.currentMinutes)} ({goal.currentSessions} sesi)
                          </span>
                        </div>
                      </div>

                      {isCompleted && goal.achievementNote && (
                        <div className="p-2 bg-[#0d1f16] border border-[#00ff66]/50 text-xs font-silkscreen text-[#b5f2ce]">
                          🏆 Hasil: {goal.achievementNote}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Card Actions */}
                <div className="pt-3 space-y-1.5">
                  {isDaily ? (
                    isActive ? (
                      <div className="py-1.5 px-2 bg-[#00f0ff]/10 border border-[#00f0ff] text-[#00f0ff] text-[11px] font-silkscreen flex items-center justify-center gap-1.5">
                        <Zap size={12} />
                        <span>⭐ Terhubung Langsung ke Timer & Log Sesi</span>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleActivateGoal(goal)}
                        className="w-full py-1.5 px-2 bg-[#1b1730] hover:bg-[#282146] text-[#00f0ff] border border-[#3b335c] hover:border-[#00f0ff] text-[11px] font-silkscreen cursor-pointer flex items-center justify-center gap-1.5 transition-all"
                      >
                        <Target size={12} />
                        <span>Jadikan Target Aktif Timer</span>
                      </button>
                    )
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {!isCompleted &&
                        (isActive ? (
                          <div className="py-1.5 px-2 bg-[#00f0ff]/10 border border-[#00f0ff] text-[#00f0ff] text-[11px] font-silkscreen flex items-center justify-center gap-1">
                            <Zap size={12} />
                            <span>Aktif di Timer</span>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleActivateGoal(goal)}
                            className="py-1.5 px-2 bg-[#1b1730] hover:bg-[#282146] text-[#00f0ff] border border-[#3b335c] hover:border-[#00f0ff] text-[11px] font-silkscreen cursor-pointer flex items-center justify-center gap-1 transition-all"
                            title="Log jam belajar Pomodoro ke goal ini"
                          >
                            <Target size={12} />
                            <span>Fokus untuk Goal Ini</span>
                          </button>
                        ))}

                      <button
                        type="button"
                        onClick={() => setCompletingGoal(goal)}
                        className={`py-1.5 px-2 text-xs font-silkscreen font-bold border cursor-pointer flex items-center justify-center gap-1.5 transition-all ${
                          isCompleted
                            ? "sm:col-span-2 bg-[#00ff66] text-black border-black"
                            : "bg-[#1c1830] hover:bg-[#282245] text-[#ffd700] border-[#3f3562] hover:border-[#ffd700]"
                        }`}
                      >
                        <CheckCircle size={13} />
                        <span>
                          {isCompleted
                            ? "✓ Sudah Selesai (Atur / Edit Hasil)"
                            : "Set Selesai / Ujian Selesai"}
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <AddGoalModal
        isOpen={isAddOpen || Boolean(editingGoal)}
        onClose={() => {
          setIsAddOpen(false);
          setEditingGoal(null);
        }}
        defaultPeriod={selectedTab === "achieved" ? "milestone" : selectedTab}
        goalToEdit={editingGoal}
      />

      <CompleteGoalModal
        goal={completingGoal}
        onClose={() => setCompletingGoal(null)}
      />
    </div>
  );
};
