import React, { useState, useEffect } from 'react';
import { Trophy, CheckCircle, Clock, Sparkles } from 'lucide-react';
import { useGoalStore } from '../../store/useGoalStore';
import type { Goal } from '../../types/goal';
import { formatMinutes } from '../../utils/formatters';
import { PixelModal } from '../ui/PixelModal';
import { PixelButton } from '../ui/PixelButton';

interface CompleteGoalModalProps {
  goal: Goal | null;
  onClose: () => void;
}

export const CompleteGoalModal: React.FC<CompleteGoalModalProps> = ({ goal, onClose }) => {
  const { completeGoalWithOutcome } = useGoalStore();

  const [isCompleted, setIsCompleted] = useState(true);
  const [achievedValue, setAchievedValue] = useState('');
  const [achievementNote, setAchievementNote] = useState('');

  useEffect(() => {
    if (!goal) return;
    // Default to marking as completed if currently not completed; if already completed, show current state for editing
    const defaultStatus = !goal.completed ? true : true;
    setIsCompleted(defaultStatus);

    if (goal.targetValue !== undefined) {
      const initialVal =
        goal.completed && goal.currentValue !== undefined
          ? goal.currentValue
          : goal.targetValue;
      setAchievedValue(String(initialVal));
    } else if (goal.currentValue !== undefined) {
      setAchievedValue(String(goal.currentValue));
    } else {
      setAchievedValue('');
    }

    setAchievementNote(goal.achievementNote || '');
  }, [goal]);

  if (!goal) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedVal =
      achievedValue.trim() !== '' ? parseFloat(achievedValue) : undefined;

    completeGoalWithOutcome(goal.id, {
      completed: isCompleted,
      achievedValue: parsedVal,
      achievementNote: achievementNote.trim() || undefined,
    });
    onClose();
  };

  return (
    <PixelModal
      isOpen={Boolean(goal)}
      onClose={onClose}
      title="🏆 Setting Penyelesaian Goal / Ujian"
      maxWidth="sm"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-xs font-silkscreen">
        {/* Goal Summary */}
        <div className="p-3 bg-[#130f21] border-2 border-[#3b335c] space-y-1.5">
          <div className="text-[10px] font-pixel text-[#00f0ff]">TARGET GOAL:</div>
          <h4 className="text-sm font-bold text-[#f0edf6] leading-snug">{goal.title}</h4>
          {goal.currentMinutes > 0 && (
            <div className="text-[11px] text-[#9f97ba] flex items-center gap-1.5 pt-1">
              <Clock size={12} className="text-[#ffd700]" />
              <span>
                Total Fokus Persiapan: <strong className="text-[#ffd700]">{formatMinutes(goal.currentMinutes)}</strong> ({goal.currentSessions} sesi)
              </span>
            </div>
          )}
        </div>

        {/* Status Selection */}
        <div className="space-y-1.5">
          <label className="block text-xs text-[#9f97ba]">Pilih Status Goal Ini:</label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setIsCompleted(true)}
              className={`p-2.5 border-2 cursor-pointer flex items-center justify-center gap-1.5 transition-all ${
                isCompleted
                  ? 'bg-[#00ff66] text-black border-black font-bold shadow-[2px_2px_0px_#000]'
                  : 'bg-[#151224] text-[#9f97ba] border-[#2f274a]'
              }`}
            >
              <CheckCircle size={14} />
              <span>Sudah Selesai</span>
            </button>

            <button
              type="button"
              onClick={() => setIsCompleted(false)}
              className={`p-2.5 border-2 cursor-pointer flex items-center justify-center gap-1.5 transition-all ${
                !isCompleted
                  ? 'bg-[#ffd700] text-black border-black font-bold shadow-[2px_2px_0px_#000]'
                  : 'bg-[#151224] text-[#9f97ba] border-[#2f274a]'
              }`}
            >
              <Clock size={14} />
              <span>Belum Selesai</span>
            </button>
          </div>
        </div>

        {/* Optional Outcome Value / Exam Score */}
        {(goal.targetValue !== undefined || isCompleted) && (
          <div className="p-3 bg-[#101e17] border border-[#2a4a37] space-y-2">
            <label className="block text-[11px] text-[#00ff66] font-bold">
              {goal.targetValue !== undefined
                ? `Hasil / ${goal.valueUnit || 'Skor'} Akhir (Target: ${goal.targetValue} ${goal.valueUnit || ''}):`
                : 'Hasil / Skor Akhir (Opsional):'}
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                step="any"
                placeholder={goal.targetValue !== undefined ? String(goal.targetValue) : 'Contoh: 100'}
                value={achievedValue}
                onChange={(e) => setAchievedValue(e.target.value)}
                className="flex-1 bg-[#09120e] border-2 border-[#2a4a37] focus:border-[#00ff66] p-2 text-sm text-[#ffd700] font-pixel outline-none"
              />
              {goal.valueUnit && (
                <span className="px-2.5 py-2 bg-[#162b20] border border-[#2a4a37] text-[#00ff66] font-pixel text-xs">
                  {goal.valueUnit}
                </span>
              )}
            </div>
          </div>
        )}

        {/* Achievement Reflection Note */}
        <div>
          <label className="block text-[11px] text-[#9f97ba] mb-1 flex items-center gap-1">
            <Sparkles size={11} className="text-[#ffd700]" />
            Catatan Kelulusan / Hasil Akhir (Opsional):
          </label>
          <textarea
            rows={2}
            placeholder="Contoh: Ujian selesai! Berhasil meraih nilai 100 berkat fokus rutin!"
            value={achievementNote}
            onChange={(e) => setAchievementNote(e.target.value)}
            className="w-full bg-[#0d0c15] border-2 border-[#3b335c] p-2 text-xs text-[#f0edf6] focus:border-[#00f0ff] outline-none resize-none"
          />
        </div>

        <div className="pt-2 flex justify-end gap-2 border-t border-[#2b2545]">
          <PixelButton type="button" variant="retro-dark" size="sm" onClick={onClose}>
            Batal
          </PixelButton>
          <PixelButton type="submit" variant={isCompleted ? 'accent' : 'primary'} size="sm">
            <Trophy size={13} />
            <span>{isCompleted ? 'Simpan & Tandai Selesai!' : 'Simpan Status'}</span>
          </PixelButton>
        </div>
      </form>
    </PixelModal>
  );
};
