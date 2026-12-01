import React, { useState } from 'react';
import {
  Volume2,
  Monitor,
  Bell,
  Palette,
  RotateCcw,
  Clock,
  Headphones,
  ShieldAlert,
  Sparkles,
  Smartphone,
  Download,
  Upload,
  Sliders,
  Database,
  Play,
} from 'lucide-react';
import { useSettingsStore } from '../../store/useSettingsStore';
import { useGamifyStore } from '../../store/useGamifyStore';
import { useTimerStore } from '../../store/useTimerStore';
import { useGoalStore } from '../../store/useGoalStore';
import { useStatsStore } from '../../store/useStatsStore';
import { soundFx } from '../../audio/synthAudio';
import type { AmbientSoundType } from '../../audio/ambientNoise';
import { formatCutoffHour } from '../../utils/formatters';
import { PixelModal } from '../ui/PixelModal';
import { PixelButton } from '../ui/PixelButton';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type SettingsTab = 'audio' | 'timer' | 'gameplay' | 'data';

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  const {
    theme,
    setTheme,
    crtScanlines,
    toggleCrtScanlines,
    soundVolume,
    setSoundVolume,
    isMuted,
    toggleMute,
    ambientType,
    setAmbientType,
    ambientVolume,
    setAmbientVolume,
    autoStartBreaks,
    toggleAutoStartBreaks,
    autoStartPomodoros,
    toggleAutoStartPomodoros,
    notificationsEnabled,
    toggleNotifications,
    vibrationEnabled,
    toggleVibration,
    strictPenaltyEnabled,
    toggleStrictPenalty,
    goalCelebrationEnabled,
    toggleGoalCelebration,
    dailyCutoffHour,
    setDailyCutoffHour,
  } = useSettingsStore();

  const { presets, updateCustomPreset, selectPreset } = useTimerStore();
  const { exportDataJson, importDataJson } = useStatsStore();

  const customPreset = presets.find((p) => p.id === 'custom') || {
    focusMinutes: 30,
    shortBreakMinutes: 7,
    longBreakMinutes: 18,
    roundsBeforeLongBreak: 4,
  };

  const [activeTab, setActiveTab] = useState<SettingsTab>('audio');
  const [customForm, setCustomForm] = useState({
    focusMinutes: customPreset.focusMinutes,
    shortBreakMinutes: customPreset.shortBreakMinutes,
    longBreakMinutes: customPreset.longBreakMinutes,
    roundsBeforeLongBreak: customPreset.roundsBeforeLongBreak,
  });
  const [feedbackMsg, setFeedbackMsg] = useState<string>('');

  const showFeedback = (msg: string) => {
    setFeedbackMsg(msg);
    setTimeout(() => setFeedbackMsg(''), 3000);
  };

  const themes = [
    { id: 'default', name: 'Cyber Dungeon', color: '#ff0055' },
    { id: 'gameboy', name: 'GameBoy 1989', color: '#8bac0f' },
    { id: 'arcade', name: 'Arcade Neon', color: '#ff2a6d' },
    { id: 'amber', name: 'Amber CRT', color: '#ffb000' },
    { id: 'sakura', name: 'Sakura Dream', color: '#ff7ebb' },
  ];

  const handleSaveCustomPreset = (e: React.FormEvent) => {
    e.preventDefault();
    updateCustomPreset(customForm);
    selectPreset('custom');
    showFeedback('✓ Durasi Custom Preset tersimpan & langsung aktif!');
  };

  const handleCutoffChange = (hour: number) => {
    setDailyCutoffHour(hour);
    useGoalStore.getState().checkAndRolloverDailyGoals();
    useGamifyStore.getState().checkAndRolloverDailyQuests();
    showFeedback(`✓ Siklus reset harian diatur ke ${formatCutoffHour(hour)}`);
  };

  const handleExport = () => {
    const jsonStr = exportDataJson();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chronoquest-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showFeedback('✓ Backup JSON statistik berhasil diunduh!');
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        const success = importDataJson(content);
        if (success) {
          useGoalStore.getState().syncDailyGoalsWithSessions();
          showFeedback('✓ Data statistik berhasil di-restore!');
        } else {
          showFeedback('✗ Format file JSON tidak valid.');
        }
      }
    };
    reader.readAsText(file);
  };

  const handleTestNotification = () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      showFeedback('Browser tidak mendukung Notifikasi Desktop.');
      return;
    }
    if (Notification.permission === 'granted') {
      new Notification('⚔️ Tes Notifikasi ChronoQuest', {
        body: 'Notifikasi bekerja sempurna! Kamu siap menaklukkan sesi fokus.',
        icon: '/favicon.svg',
      });
      showFeedback('✓ Notifikasi percobaan dikirim!');
    } else {
      toggleNotifications();
    }
  };

  const handleResetData = () => {
    if (confirm('PERINGATAN: Apakah kamu yakin ingin mereset semua data progres, level, goal, dan sesi?')) {
      localStorage.clear();
      window.location.reload();
    }
  };

  return (
    <PixelModal isOpen={isOpen} onClose={onClose} title="⚙️ Pengaturan Sistem & Fitur" maxWidth="lg">
      <div className="space-y-4 text-xs font-silkscreen">
        {/* Settings Category Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pb-2 border-b-2 border-[#2b2545]">
          <button
            type="button"
            onClick={() => setActiveTab('audio')}
            className={`px-2.5 py-2 border-2 flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
              activeTab === 'audio'
                ? 'bg-[#00f0ff] text-black border-black font-bold shadow-[2px_2px_0px_#000]'
                : 'bg-[#130f21] text-[#9f97ba] border-[#2b2545] hover:text-white'
            }`}
          >
            <Volume2 size={14} />
            <span>Audio & Tema</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('timer')}
            className={`px-2.5 py-2 border-2 flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
              activeTab === 'timer'
                ? 'bg-[#00f0ff] text-black border-black font-bold shadow-[2px_2px_0px_#000]'
                : 'bg-[#130f21] text-[#9f97ba] border-[#2b2545] hover:text-white'
            }`}
          >
            <Sliders size={14} />
            <span>Timer & Alarm</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('gameplay')}
            className={`px-2.5 py-2 border-2 flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
              activeTab === 'gameplay'
                ? 'bg-[#00f0ff] text-black border-black font-bold shadow-[2px_2px_0px_#000]'
                : 'bg-[#130f21] text-[#9f97ba] border-[#2b2545] hover:text-white'
            }`}
          >
            <Clock size={14} />
            <span>Siklus & RPG</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('data')}
            className={`px-2.5 py-2 border-2 flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
              activeTab === 'data'
                ? 'bg-[#00f0ff] text-black border-black font-bold shadow-[2px_2px_0px_#000]'
                : 'bg-[#130f21] text-[#9f97ba] border-[#2b2545] hover:text-white'
            }`}
          >
            <Database size={14} />
            <span>Backup Data</span>
          </button>
        </div>

        {/* Feedback Banner */}
        {feedbackMsg && (
          <div className="p-2.5 bg-[#0f2419] border-2 border-[#00ff66] text-[#00ff66] text-xs font-silkscreen">
            {feedbackMsg}
          </div>
        )}

        {/* TAB 1: AUDIO & VISUAL */}
        {activeTab === 'audio' && (
          <div className="space-y-4">
            {/* Sound FX Settings */}
            <div className="space-y-2 p-3 bg-[#130f21] border-2 border-[#2b2545]">
              <div className="flex items-center justify-between text-[#f0edf6]">
                <span className="flex items-center gap-1.5 text-sm font-bold text-[#00f0ff]">
                  <Volume2 size={16} /> Volume Efek Suara 8-Bit
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => soundFx.playCoin()}
                    className="px-2 py-0.5 border border-[#3b335c] bg-[#1e1736] text-[#ffd700] hover:border-[#ffd700] cursor-pointer flex items-center gap-1"
                    title="Tes suara efek 8-bit"
                  >
                    <Play size={10} /> Tes
                  </button>
                  <button
                    type="button"
                    onClick={toggleMute}
                    className={`px-2 py-0.5 border cursor-pointer ${
                      isMuted ? 'bg-[#ff3b30] text-white border-black' : 'bg-[#00f0ff] text-black border-black'
                    }`}
                  >
                    {isMuted ? 'MUTED' : 'ON'}
                  </button>
                </div>
              </div>

              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={soundVolume}
                onChange={(e) => setSoundVolume(parseFloat(e.target.value))}
                className="w-full accent-[#ff0055] cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-[#786f94]">
                <span>Senyap</span>
                <span>{Math.round(soundVolume * 100)}%</span>
                <span>Maksimal</span>
              </div>
            </div>

            {/* Ambient Focus Sound & Volume */}
            <div className="space-y-2.5 p-3 bg-[#130f21] border-2 border-[#2b2545]">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-sm font-bold text-[#ffd700]">
                  <Headphones size={16} /> Suara Latar Fokus (Ambience)
                </span>
                <select
                  value={ambientType}
                  onChange={(e) => setAmbientType(e.target.value as AmbientSoundType)}
                  className="bg-[#0d0c15] text-[#ffd700] border border-[#3b335c] px-2.5 py-1 outline-none cursor-pointer"
                >
                  <option value="none">Mati</option>
                  <option value="rain">Hujan Pixel Lo-Fi</option>
                  <option value="brown">Brown Noise Dalam</option>
                  <option value="cosmic">Cosmic Drone 432Hz</option>
                </select>
              </div>

              <div>
                <div className="flex justify-between text-[10px] text-[#9f97ba] mb-1">
                  <span>Volume Ambience</span>
                  <span>{Math.round(ambientVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={ambientVolume}
                  onChange={(e) => setAmbientVolume(parseFloat(e.target.value))}
                  className="w-full accent-[#ffd700] cursor-pointer"
                />
              </div>
            </div>

            {/* Display / CRT Scanlines */}
            <div className="flex items-center justify-between p-3 bg-[#130f21] border-2 border-[#2b2545]">
              <div>
                <div className="flex items-center gap-1.5 text-sm font-bold text-[#f0edf6]">
                  <Monitor size={16} className="text-[#ffd700]" />
                  Efek Layar CRT Retro (Scanlines)
                </div>
                <p className="text-[11px] text-[#786f94] mt-0.5">
                  Menampilkan garis pindai tabung monitor retro 80-an di seluruh layar.
                </p>
              </div>

              <button
                type="button"
                onClick={toggleCrtScanlines}
                className={`px-3 py-1 font-pixel text-xs border cursor-pointer shrink-0 ${
                  crtScanlines ? 'bg-[#00ff66] text-black border-black' : 'bg-[#2a2444] text-[#8e85aa] border-black'
                }`}
              >
                {crtScanlines ? 'AKTIF' : 'NONAKTIF'}
              </button>
            </div>

            {/* Theme Selector */}
            <div className="space-y-2 p-3 bg-[#130f21] border-2 border-[#2b2545]">
              <div className="flex items-center gap-1.5 text-sm font-bold text-[#f0edf6] mb-1">
                <Palette size={16} className="text-[#b388ff]" />
                Ganti Tema Tampilan (Color Palette)
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {themes.map((t) => (
                  <button
                    type="button"
                    key={t.id}
                    onClick={() => {
                      setTheme(t.id);
                      const themeItemId = t.id === 'default' ? 'theme-cyber' : `theme-${t.id}`;
                      useGamifyStore.setState((s) => ({
                        shopItems: s.shopItems.map((item) =>
                          item.category === 'theme'
                            ? { ...item, equipped: item.id === themeItemId }
                            : item,
                        ),
                      }));
                    }}
                    className={`p-2 border text-left cursor-pointer transition-all flex items-center gap-2 ${
                      theme === t.id
                        ? 'border-[#00f0ff] bg-[#241a3d] text-white font-bold'
                        : 'border-[#2f274a] bg-[#171326] text-[#9f97ba]'
                    }`}
                  >
                    <span className="w-3 h-3 border border-black shrink-0" style={{ backgroundColor: t.color }} />
                    <span className="text-[11px] truncate">{t.name}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: TIMER & ALARM */}
        {activeTab === 'timer' && (
          <div className="space-y-4">
            {/* Automation switches */}
            <div className="space-y-3 p-3 bg-[#130f21] border-2 border-[#2b2545]">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <span className="text-[#f0edf6] font-bold block">Otomatis Mulai Istirahat</span>
                  <span className="text-[10px] text-[#786f94]">
                    Langsung jalankan timer istirahat begitu sesi fokus selesai.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={toggleAutoStartBreaks}
                  className={`px-3 py-1 font-pixel text-xs border cursor-pointer shrink-0 ${
                    autoStartBreaks ? 'bg-[#00ff66] text-black border-black' : 'bg-[#2a2444] text-[#8e85aa] border-black'
                  }`}
                >
                  {autoStartBreaks ? 'YA' : 'TIDAK'}
                </button>
              </div>

              <div className="flex items-center justify-between gap-3 pt-2.5 border-t border-[#231d37]">
                <div>
                  <span className="text-[#f0edf6] font-bold block">Otomatis Mulai Sesi Fokus Berikutnya</span>
                  <span className="text-[10px] text-[#786f94]">
                    Langsung mulai ronde fokus baru ketika waktu istirahat habis.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={toggleAutoStartPomodoros}
                  className={`px-3 py-1 font-pixel text-xs border cursor-pointer shrink-0 ${
                    autoStartPomodoros ? 'bg-[#00ff66] text-black border-black' : 'bg-[#2a2444] text-[#8e85aa] border-black'
                  }`}
                >
                  {autoStartPomodoros ? 'YA' : 'TIDAK'}
                </button>
              </div>
            </div>

            {/* Notification & Vibration */}
            <div className="space-y-3 p-3 bg-[#130f21] border-2 border-[#2b2545]">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-1.5 text-sm font-bold text-[#f0edf6]">
                    <Bell size={15} className="text-[#ff0055]" />
                    Notifikasi Desktop Browser
                  </div>
                  <p className="text-[10px] text-[#786f94] mt-0.5">
                    Kirim alarm notifikasi sistem saat timer fokus / istirahat selesai.
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {notificationsEnabled && (
                    <button
                      type="button"
                      onClick={handleTestNotification}
                      className="px-2 py-1 border border-[#3b335c] bg-[#1e1736] text-[#00f0ff] hover:border-[#00f0ff] cursor-pointer text-[10px]"
                    >
                      Tes
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => toggleNotifications()}
                    className={`px-3 py-1 font-pixel text-xs border cursor-pointer ${
                      notificationsEnabled ? 'bg-[#00ff66] text-black border-black' : 'bg-[#2a2444] text-[#8e85aa] border-black'
                    }`}
                  >
                    {notificationsEnabled ? 'AKTIF' : 'NONAKTIF'}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pt-2.5 border-t border-[#231d37]">
                <div>
                  <div className="flex items-center gap-1.5 text-sm font-bold text-[#f0edf6]">
                    <Smartphone size={15} className="text-[#00f0ff]" />
                    Getaran Perangkat (Mobile Vibration)
                  </div>
                  <p className="text-[10px] text-[#786f94] mt-0.5">
                    Getarkan HP saat waktu fokus atau istirahat berakhir.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={toggleVibration}
                  className={`px-3 py-1 font-pixel text-xs border cursor-pointer shrink-0 ${
                    vibrationEnabled ? 'bg-[#00ff66] text-black border-black' : 'bg-[#2a2444] text-[#8e85aa] border-black'
                  }`}
                >
                  {vibrationEnabled ? 'AKTIF' : 'NONAKTIF'}
                </button>
              </div>
            </div>

            {/* Quick Custom Preset Configuration */}
            <form onSubmit={handleSaveCustomPreset} className="p-3 bg-[#130f21] border-2 border-[#2b2545] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-[#ffd700] flex items-center gap-1.5">
                  <Clock size={15} /> Atur Durasi Custom Preset
                </span>
                <PixelButton type="submit" variant="primary" size="sm">
                  Simpan & Pakai
                </PixelButton>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div>
                  <label className="block text-[10px] text-[#9f97ba] mb-1">Fokus (m)</label>
                  <input
                    type="number"
                    min={1}
                    max={180}
                    value={customForm.focusMinutes}
                    onChange={(e) =>
                      setCustomForm({ ...customForm, focusMinutes: parseInt(e.target.value, 10) || 1 })
                    }
                    className="w-full bg-[#0d0c15] border border-[#3b335c] p-1.5 text-xs text-[#00f0ff] font-pixel outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-[#9f97ba] mb-1">Break Pendek</label>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={customForm.shortBreakMinutes}
                    onChange={(e) =>
                      setCustomForm({ ...customForm, shortBreakMinutes: parseInt(e.target.value, 10) || 1 })
                    }
                    className="w-full bg-[#0d0c15] border border-[#3b335c] p-1.5 text-xs text-[#00f0ff] font-pixel outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-[#9f97ba] mb-1">Break Panjang</label>
                  <input
                    type="number"
                    min={1}
                    max={90}
                    value={customForm.longBreakMinutes}
                    onChange={(e) =>
                      setCustomForm({ ...customForm, longBreakMinutes: parseInt(e.target.value, 10) || 1 })
                    }
                    className="w-full bg-[#0d0c15] border border-[#3b335c] p-1.5 text-xs text-[#00f0ff] font-pixel outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-[#9f97ba] mb-1">Ronde/Siklus</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={customForm.roundsBeforeLongBreak}
                    onChange={(e) =>
                      setCustomForm({
                        ...customForm,
                        roundsBeforeLongBreak: parseInt(e.target.value, 10) || 1,
                      })
                    }
                    className="w-full bg-[#0d0c15] border border-[#3b335c] p-1.5 text-xs text-[#00f0ff] font-pixel outline-none"
                  />
                </div>
              </div>
            </form>
          </div>
        )}

        {/* TAB 3: GAMEPLAY & SIKLUS HARIAN */}
        {activeTab === 'gameplay' && (
          <div className="space-y-4">
            {/* Configurable Daily Rollover Cutoff Hour */}
            <div className="space-y-2.5 p-3 bg-[#130f21] border-2 border-[#2b2545]">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[#f0edf6]">
                <span className="flex items-center gap-1.5 text-sm font-bold text-[#ffd700]">
                  <Clock size={16} /> Jam Reset Harian (Daily Cutoff)
                </span>
                <select
                  value={dailyCutoffHour}
                  onChange={(e) => handleCutoffChange(parseInt(e.target.value, 10))}
                  className="bg-[#0d0c15] border-2 border-[#00ff66] px-2.5 py-1 text-xs font-pixel text-[#00ff66] outline-none cursor-pointer"
                >
                  {[0, 3, 4, 5, 6, 7, 8, 9, 10].map((hr) => (
                    <option key={hr} value={hr}>
                      {formatCutoffHour(hr)} {hr === 7 ? '(Default Malam)' : hr === 0 ? '(Tengah Malam)' : ''}
                    </option>
                  ))}
                </select>
              </div>
              <p className="text-[11px] text-[#9f97ba] leading-relaxed">
                Sesi fokus sebelum jam ini (misalnya lembur dini hari) tetap dihitung ke hari kerja sebelumnya. Tepat pada pukul <strong>{formatCutoffHour(dailyCutoffHour)}</strong>, total fokus & target harian baru dimulai dan goal kemarin yang tercapai diabadikan di Arsip.
              </p>
            </div>

            {/* Strict Mode HP Penalty */}
            <div className="flex items-center justify-between gap-3 p-3 bg-[#130f21] border-2 border-[#2b2545]">
              <div>
                <div className="flex items-center gap-1.5 text-sm font-bold text-[#f0edf6]">
                  <ShieldAlert size={16} className="text-[#ff0055]" />
                  Mode Disiplin Ketat (Penalti -10 HP)
                </div>
                <p className="text-[11px] text-[#786f94] mt-0.5">
                  Hero menerima -10 HP jika kamu mereset/membatalkan sesi fokus setelah berjalan 30 detik.
                </p>
              </div>

              <button
                type="button"
                onClick={toggleStrictPenalty}
                className={`px-3 py-1 font-pixel text-xs border cursor-pointer shrink-0 ${
                  strictPenaltyEnabled ? 'bg-[#00ff66] text-black border-black' : 'bg-[#2a2444] text-[#8e85aa] border-black'
                }`}
              >
                {strictPenaltyEnabled ? 'AKTIF' : 'NONAKTIF'}
              </button>
            </div>

            {/* Goal Celebration Effects */}
            <div className="flex items-center justify-between gap-3 p-3 bg-[#130f21] border-2 border-[#2b2545]">
              <div>
                <div className="flex items-center gap-1.5 text-sm font-bold text-[#f0edf6]">
                  <Sparkles size={16} className="text-[#ffd700]" />
                  Selebrasi & Confetti Goal Tercapai
                </div>
                <p className="text-[11px] text-[#786f94] mt-0.5">
                  Putar efek konfeti dan fanfare kemenangan setiap kali sebuah target berhasil dicapai.
                </p>
              </div>

              <button
                type="button"
                onClick={toggleGoalCelebration}
                className={`px-3 py-1 font-pixel text-xs border cursor-pointer shrink-0 ${
                  goalCelebrationEnabled ? 'bg-[#00ff66] text-black border-black' : 'bg-[#2a2444] text-[#8e85aa] border-black'
                }`}
              >
                {goalCelebrationEnabled ? 'AKTIF' : 'NONAKTIF'}
              </button>
            </div>
          </div>
        )}

        {/* TAB 4: BACKUP DATA & RESET */}
        {activeTab === 'data' && (
          <div className="space-y-4">
            <div className="p-3.5 bg-[#130f21] border-2 border-[#2b2545] space-y-3">
              <div className="text-sm font-bold text-[#00f0ff] flex items-center gap-1.5">
                <Database size={16} /> Cadangkan & Pulihkan Data Statistik
              </div>
              <p className="text-[11px] text-[#9f97ba] leading-relaxed">
                Simpan cadangan log sesi fokus dan streak kamu dalam file JSON, atau pulihkan data dari file backup sebelumnya.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <PixelButton type="button" variant="primary" size="sm" onClick={handleExport}>
                  <Download size={13} />
                  <span>Ekspor Backup JSON</span>
                </PixelButton>

                <label className="cursor-pointer inline-flex items-center">
                  <input type="file" accept=".json" onChange={handleImport} className="hidden" />
                  <span className="pixel-btn inline-flex items-center justify-center font-bold tracking-wider uppercase bg-[#211c38] text-[#f0edf6] border-2 border-black hover:bg-[#2c264a] text-xs px-3 py-1.5 font-silkscreen gap-1.5">
                    <Upload size={13} />
                    <span>Impor Backup JSON</span>
                  </span>
                </label>
              </div>
            </div>

            <div className="p-3.5 bg-[#241016] border-2 border-[#ff3b30]/60 space-y-2">
              <div className="text-sm font-bold text-[#ff3b30] flex items-center gap-1.5">
                <RotateCcw size={16} /> Zona Bahaya (Factory Reset)
              </div>
              <p className="text-[11px] text-[#d4a3a8]">
                Menghapus seluruh progres lokal termasuk Hero, Level, Gold, Identitas, Goal, Arsip, Jadwal, dan Statistik.
              </p>
              <button
                type="button"
                onClick={handleResetData}
                className="px-3 py-1.5 bg-[#ff3b30] text-white font-pixel text-[11px] border-2 border-black hover:bg-[#d92b21] cursor-pointer flex items-center gap-1.5"
              >
                <RotateCcw size={12} /> Reset Ulang Semua Data
              </button>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="pt-2 flex justify-end items-center border-t border-[#2b2545]">
          <PixelButton variant="primary" size="sm" onClick={onClose}>
            Tutup Pengaturan
          </PixelButton>
        </div>
      </div>
    </PixelModal>
  );
};
