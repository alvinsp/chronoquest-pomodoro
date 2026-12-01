import React, { useState, useEffect } from 'react';
import { Trophy, Calendar, Target } from 'lucide-react';
import { useGoalStore } from '../../store/useGoalStore';
import { useTimerStore } from '../../store/useTimerStore';
import type { Goal, GoalPeriod } from '../../types/goal';
import { PixelModal } from '../ui/PixelModal';
import { PixelButton } from '../ui/PixelButton';
import { getTodayDateString } from '../../utils/formatters';

interface AddGoalModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultPeriod?: GoalPeriod;
  goalToEdit?: Goal | null;
}

export const AddGoalModal: React.FC<AddGoalModalProps> = ({
  isOpen,
  onClose,
  defaultPeriod = 'daily',
  goalToEdit,
}) => {
  const { identities, addGoal, updateGoal, completeGoalWithOutcome, activeGoalId } = useGoalStore();
  const { setTaskTitle, setActiveIdentityId: setTimerIdentityId } = useTimerStore();

  const [form, setForm] = useState({
    title: '',
    period: defaultPeriod as GoalPeriod,
    identityId: identities[0]?.id || '',
    targetMinutes: 60,
    targetSessions: 2,
    targetValue: '' as string,
    currentValue: '' as string,
    valueUnit: 'Skor',
    deadlineDate: '',
    notes: '',
    completed: false,
    achievementNote: '',
  });

  useEffect(() => {
    if (goalToEdit) {
      setForm({
        title: goalToEdit.title,
        period: goalToEdit.period,
        identityId: goalToEdit.identityId || (identities[0]?.id ?? ''),
        targetMinutes: goalToEdit.targetMinutes || 60,
        targetSessions: goalToEdit.targetSessions || 2,
        targetValue: goalToEdit.targetValue !== undefined ? String(goalToEdit.targetValue) : '',
        currentValue: goalToEdit.currentValue !== undefined ? String(goalToEdit.currentValue) : '',
        valueUnit: goalToEdit.valueUnit || 'Skor',
        deadlineDate: goalToEdit.deadlineDate || '',
        notes: goalToEdit.notes || '',
        completed: Boolean(goalToEdit.completed),
        achievementNote: goalToEdit.achievementNote || '',
      });
    } else {
      setForm({
        title: '',
        period: defaultPeriod,
        identityId: identities[0]?.id || '',
        targetMinutes: 60,
        targetSessions: 2,
        targetValue: '',
        currentValue: '',
        valueUnit: 'Skor',
        deadlineDate: '',
        notes: '',
        completed: false,
        achievementNote: '',
      });
    }
  }, [goalToEdit, isOpen, defaultPeriod, identities]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;

    const todayStr = getTodayDateString();
    const currentYear = new Date().getFullYear();
    const currentMonth = new Date().getMonth() + 1;
    const isDaily = form.period === 'daily';

    const parsedTargetVal =
      !isDaily && form.targetValue.trim() !== ''
        ? parseFloat(form.targetValue)
        : undefined;
    const parsedCurrentVal =
      !isDaily && form.currentValue.trim() !== ''
        ? parseFloat(form.currentValue)
        : parsedTargetVal !== undefined
          ? 0
          : undefined;

    if (goalToEdit) {
      updateGoal(goalToEdit.id, {
        title: form.title.trim(),
        period: form.period,
        identityId: form.identityId || (identities[0]?.id ?? 'default'),
        targetMinutes: isDaily ? form.targetMinutes : goalToEdit.period !== 'daily' ? 0 : 0,
        targetSessions: isDaily ? form.targetSessions : 0,
        targetValue: parsedTargetVal,
        currentValue: parsedCurrentVal,
        valueUnit: parsedTargetVal !== undefined ? form.valueUnit.trim() || 'Skor' : undefined,
        deadlineDate: !isDaily && form.deadlineDate ? form.deadlineDate : undefined,
        date: isDaily ? (goalToEdit.date || todayStr) : undefined,
        month: form.period === 'monthly' ? (goalToEdit.month || currentMonth) : undefined,
        year:
          form.period === 'annually' || form.period === 'monthly'
            ? (goalToEdit.year || currentYear)
            : undefined,
        notes: form.notes.trim() || undefined,
      });

      // Apply completion status setting if changed or already completed with updated notes
      if (form.completed !== Boolean(goalToEdit.completed) || form.completed) {
        completeGoalWithOutcome(goalToEdit.id, {
          completed: form.completed,
          achievedValue: parsedCurrentVal,
          achievementNote: form.achievementNote,
        });
      }

      if (activeGoalId === goalToEdit.id) {
        setTaskTitle(form.title.trim());
        if (form.identityId) {
          setTimerIdentityId(form.identityId);
        }
      }
    } else {
      addGoal({
        title: form.title.trim(),
        period: form.period,
        identityId: form.identityId || (identities[0]?.id ?? 'default'),
        targetMinutes: isDaily ? form.targetMinutes : 0,
        targetSessions: isDaily ? form.targetSessions : 0,
        targetValue: parsedTargetVal,
        currentValue: parsedCurrentVal,
        valueUnit: parsedTargetVal !== undefined ? form.valueUnit.trim() || 'Skor' : undefined,
        deadlineDate: !isDaily && form.deadlineDate ? form.deadlineDate : undefined,
        date: isDaily ? todayStr : undefined,
        month: form.period === 'monthly' ? currentMonth : undefined,
        year:
          form.period === 'annually' || form.period === 'monthly' ? currentYear : undefined,
        notes: form.notes.trim() || undefined,
      });
    }

    onClose();
  };

  return (
    <PixelModal
      isOpen={isOpen}
      onClose={onClose}
      title={goalToEdit ? '✏️ Edit & Setting Goal' : '🎯 Tambah Goal Baru'}
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-silkscreen text-[#9f97ba] mb-1">
            Jenis / Periode Goal:
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {(
              [
                { id: 'daily', label: 'Harian' },
                { id: 'milestone', label: 'Ujian / Khusus' },
                { id: 'monthly', label: 'Bulanan' },
                { id: 'annually', label: 'Tahunan' },
              ] as const
            ).map((p) => (
              <button
                type="button"
                key={p.id}
                onClick={() => setForm({ ...form, period: p.id })}
                className={`py-1.5 px-2 text-xs font-silkscreen uppercase border-2 cursor-pointer transition-all ${
                  form.period === p.id
                    ? 'bg-[#00f0ff] text-black border-black font-bold shadow-[2px_2px_0px_#000]'
                    : 'bg-[#151224] text-[#9f97ba] border-[#2f274a] hover:text-white'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
          {form.period === 'milestone' && (
            <p className="text-[11px] font-silkscreen text-[#00ff66] mt-1.5">
              ✓ Tidak di-reset harian! Goal tetap aktif sampai kamu menandai ujian/target ini selesai.
            </p>
          )}
        </div>

        <div>
          <label className="block text-xs font-silkscreen text-[#9f97ba] mb-1">
            Judul Goal / Target Pencapaian:
          </label>
          <input
            type="text"
            required
            placeholder={
              form.period === 'milestone'
                ? 'Contoh: Dapatkan Skor Ujian 100 / Lulus Sertifikasi...'
                : 'Contoh: Selesaikan 4 sesi microservices / Belajar Bab 3...'
            }
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="w-full bg-[#0d0c15] border-2 border-[#3b335c] p-2 text-sm text-[#f0edf6] font-medium focus:border-[#00f0ff] outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-silkscreen text-[#9f97ba] mb-1">
            Tautkan ke Identitas:
          </label>
          <select
            value={form.identityId}
            onChange={(e) => setForm({ ...form, identityId: e.target.value })}
            className="w-full bg-[#0d0c15] border-2 border-[#3b335c] p-2 text-sm text-[#00f0ff] font-silkscreen focus:border-[#00f0ff] outline-none cursor-pointer"
          >
            {identities.map((id) => (
              <option key={id.id} value={id.id}>
                {id.name}
              </option>
            ))}
          </select>
        </div>

        {form.period === 'daily' ? (
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-silkscreen text-[#9f97ba] mb-1">
                Target (Menit):
              </label>
              <input
                type="number"
                min={1}
                required
                value={form.targetMinutes}
                onChange={(e) =>
                  setForm({ ...form, targetMinutes: parseInt(e.target.value, 10) || 1 })
                }
                className="w-full bg-[#0d0c15] border-2 border-[#3b335c] p-2 text-sm text-[#ffd700] font-pixel focus:border-[#ffd700] outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-silkscreen text-[#9f97ba] mb-1">
                Target (Sesi):
              </label>
              <input
                type="number"
                min={1}
                required
                value={form.targetSessions}
                onChange={(e) =>
                  setForm({ ...form, targetSessions: parseInt(e.target.value, 10) || 1 })
                }
                className="w-full bg-[#0d0c15] border-2 border-[#3b335c] p-2 text-sm text-[#ffd700] font-pixel focus:border-[#ffd700] outline-none"
              />
            </div>
          </div>
        ) : (
          <div className="p-3 bg-[#110e1f] border-2 border-[#2f274c] space-y-3 text-xs font-silkscreen">
            <div className="text-[#ffd700] font-bold flex items-center gap-1.5">
              <Target size={14} />
              <span>Detail Target Nilai / Jadwal Ujian (Opsional)</span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[10px] text-[#9f97ba] mb-1">
                  Target Skor/Angka:
                </label>
                <input
                  type="number"
                  step="any"
                  placeholder="100"
                  value={form.targetValue}
                  onChange={(e) => setForm({ ...form, targetValue: e.target.value })}
                  className="w-full bg-[#0d0c15] border border-[#3b335c] p-1.5 text-xs text-[#ffd700] font-pixel outline-none focus:border-[#ffd700]"
                />
              </div>

              <div>
                <label className="block text-[10px] text-[#9f97ba] mb-1">
                  Nilai Saat Ini:
                </label>
                <input
                  type="number"
                  step="any"
                  placeholder="0"
                  value={form.currentValue}
                  onChange={(e) => setForm({ ...form, currentValue: e.target.value })}
                  className="w-full bg-[#0d0c15] border border-[#3b335c] p-1.5 text-xs text-[#00f0ff] font-pixel outline-none focus:border-[#00f0ff]"
                />
              </div>

              <div>
                <label className="block text-[10px] text-[#9f97ba] mb-1">
                  Satuan:
                </label>
                <input
                  type="text"
                  placeholder="Skor / %"
                  value={form.valueUnit}
                  onChange={(e) => setForm({ ...form, valueUnit: e.target.value })}
                  className="w-full bg-[#0d0c15] border border-[#3b335c] p-1.5 text-xs text-[#f0edf6] outline-none focus:border-[#00f0ff]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] text-[#9f97ba] mb-1 flex items-center gap-1">
                <Calendar size={11} className="text-[#00f0ff]" />
                Tanggal Ujian / Target Deadline (Opsional):
              </label>
              <input
                type="date"
                value={form.deadlineDate}
                onChange={(e) => setForm({ ...form, deadlineDate: e.target.value })}
                className="w-full bg-[#0d0c15] border border-[#3b335c] p-1.5 text-xs text-[#f0edf6] outline-none focus:border-[#00f0ff]"
              />
            </div>
          </div>
        )}

        <div>
          <label className="block text-xs font-silkscreen text-[#9f97ba] mb-1">
            Catatan / Strategi Belajar (Opsional):
          </label>
          <textarea
            rows={2}
            placeholder="Contoh: Fokus latihan soal tryout & review materi tiap malam..."
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            className="w-full bg-[#0d0c15] border-2 border-[#3b335c] p-2 text-sm text-[#f0edf6] focus:border-[#00f0ff] outline-none resize-none"
          />
        </div>

        {/* Status Setting when editing */}
        {goalToEdit && (
          <div className="p-3 bg-[#101e17] border-2 border-[#2a4a37] space-y-2.5 text-xs font-silkscreen">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#00ff66] font-bold flex items-center gap-1.5">
                <Trophy size={14} /> Setting Status Goal / Ujian:
              </span>
              <button
                type="button"
                onClick={() => {
                  const nextDone = !form.completed;
                  setForm({
                    ...form,
                    completed: nextDone,
                    currentValue:
                      nextDone && form.targetValue !== '' && !form.currentValue
                        ? form.targetValue
                        : form.currentValue,
                  });
                }}
                className={`px-3 py-1 font-pixel text-[10px] border cursor-pointer transition-all ${
                  form.completed
                    ? 'bg-[#00ff66] text-black border-black font-bold'
                    : 'bg-[#1c1830] text-[#ffd700] border-[#3b335c]'
                }`}
              >
                {form.completed ? '✓ SUDAH SELESAI' : 'BELUM SELESAI'}
              </button>
            </div>

            {form.completed && (
              <div>
                <label className="block text-[10px] text-[#9ac2ac] mb-1">
                  Catatan Hasil Akhir / Kelulusan:
                </label>
                <input
                  type="text"
                  placeholder="Contoh: Ujian selesai! Berhasil dapat nilai 100!"
                  value={form.achievementNote}
                  onChange={(e) => setForm({ ...form, achievementNote: e.target.value })}
                  className="w-full bg-[#09120e] border border-[#00ff66]/60 p-1.5 text-xs text-[#e6fff0] outline-none"
                />
              </div>
            )}
          </div>
        )}

        <div className="pt-2 flex justify-end gap-2">
          <PixelButton type="button" variant="retro-dark" size="sm" onClick={onClose}>
            Batal
          </PixelButton>
          <PixelButton type="submit" variant="primary" size="sm">
            {goalToEdit ? 'Simpan Perubahan' : 'Buat Goal'}
          </PixelButton>
        </div>
      </form>
    </PixelModal>
  );
};
