/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Book, 
  Brain, 
  MessageSquare, 
  User, 
  Sparkles, 
  Send, 
  History, 
  Settings,
  ChevronRight,
  Zap,
  Heart,
  Lightbulb,
  Ghost,
  ListTodo,
  Users,
  Menu,
  X,
  CheckCircle2,
  Circle,
  Clock,
  AlertCircle,
  Save,
  Trash2,
  Download,
  Upload
} from 'lucide-react';
import { analyzeDiaryEntry, generateTaskCommentary } from './lib/gemini';
import {
  AppCharacter,
  AppTask,
  DEFAULT_META,
  DiaryEntry,
  exportBackup,
  importBackup,
  loadSnapshot,
  newId,
  saveCharacters,
  saveEntry,
  saveMeta,
  saveTasks,
} from './lib/db';

const SKILLS = [
  // Intellect
  { name: '논리 (Logic)', icon: Zap, color: 'text-disco-intellect', bg: 'bg-disco-intellect/20', group: 'intellect' },
  { name: '백과사전 (Encyclopedia)', icon: Book, color: 'text-disco-intellect', bg: 'bg-disco-intellect/20', group: 'intellect' },
  { name: '수사학 (Rhetoric)', icon: MessageSquare, color: 'text-disco-intellect', bg: 'bg-disco-intellect/20', group: 'intellect' },
  { name: '연기 (Drama)', icon: User, color: 'text-disco-intellect', bg: 'bg-disco-intellect/20', group: 'intellect' },
  { name: '개념화 (Conceptualization)', icon: Lightbulb, color: 'text-disco-intellect', bg: 'bg-disco-intellect/20', group: 'intellect' },
  { name: '시각적 분석 (Visual Calculus)', icon: Sparkles, color: 'text-disco-intellect', bg: 'bg-disco-intellect/20', group: 'intellect' },
  
  // Psyche
  { name: '의지 (Volition)', icon: Sparkles, color: 'text-disco-psyche', bg: 'bg-disco-psyche/20', group: 'psyche' },
  { name: '공감 (Empathy)', icon: Heart, color: 'text-disco-psyche', bg: 'bg-disco-psyche/20', group: 'psyche' },
  { name: '내륙 제국 (Inland Empire)', icon: Ghost, color: 'text-disco-psyche', bg: 'bg-disco-psyche/20', group: 'psyche' },
  { name: '권위 (Authority)', icon: User, color: 'text-disco-psyche', bg: 'bg-disco-psyche/20', group: 'psyche' },
  { name: '암시 (Suggestion)', icon: MessageSquare, color: 'text-disco-psyche', bg: 'bg-disco-psyche/20', group: 'psyche' },
  { name: '기수단 (Esprit de Corps)', icon: Users, color: 'text-disco-psyche', bg: 'bg-disco-psyche/20', group: 'psyche' },
  
  // Physique
  { name: '지구력 (Endurance)', icon: Heart, color: 'text-disco-physique', bg: 'bg-disco-physique/20', group: 'physique' },
  { name: '강권 (Physical Instrument)', icon: Zap, color: 'text-disco-physique', bg: 'bg-disco-physique/20', group: 'physique' },
  { name: '고통 한계치 (Pain Threshold)', icon: AlertCircle, color: 'text-disco-physique', bg: 'bg-disco-physique/20', group: 'physique' },
  { name: '전기화학 (Electrochemistry)', icon: Sparkles, color: 'text-disco-physique', bg: 'bg-disco-physique/20', group: 'physique' },
  { name: '박명 (Half Light)', icon: Ghost, color: 'text-disco-physique', bg: 'bg-disco-physique/20', group: 'physique' },
  { name: '전율 (Shivers)', icon: Clock, color: 'text-disco-physique', bg: 'bg-disco-physique/20', group: 'physique' },
  
  // Motorics
  { name: '손/눈 협응 (Hand/Eye Coordination)', icon: Sparkles, color: 'text-disco-motorics', bg: 'bg-disco-motorics/20', group: 'motorics' },
  { name: '반사 속도 (Reaction Speed)', icon: Zap, color: 'text-disco-motorics', bg: 'bg-disco-motorics/20', group: 'motorics' },
  { name: '지각 (Perception)', icon: Lightbulb, color: 'text-disco-motorics', bg: 'bg-disco-motorics/20', group: 'motorics' },
  { name: '유연한 수사 (Savoir Faire)', icon: User, color: 'text-disco-motorics', bg: 'bg-disco-motorics/20', group: 'motorics' },
  { name: '인터페이싱 (Interfacing)', icon: Settings, color: 'text-disco-motorics', bg: 'bg-disco-motorics/20', group: 'motorics' },
  { name: '평정심 (Composure)', icon: CheckCircle2, color: 'text-disco-motorics', bg: 'bg-disco-motorics/20', group: 'motorics' },
];

type Tab = 'dialogue' | 'journal' | 'tasks' | 'characters';

export default function App() {
  const [entries, setEntries] = useState<DiaryEntry[]>([]);
  const [tasks, setTasks] = useState<AppTask[]>([]);
  const [characters, setCharacters] = useState<AppCharacter[]>([]);
  const [input, setInput] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [health, setHealth] = useState(DEFAULT_META.health);
  const [morale, setMorale] = useState(DEFAULT_META.morale);
  const [activeTab, setActiveTab] = useState<Tab>('dialogue');
  const [selectedTaskIndex, setSelectedTaskIndex] = useState<number | null>(null);
  const [selectedCharacter, setSelectedCharacter] = useState<{ index: number, char: AppCharacter } | null>(null);
  const [notification, setNotification] = useState<{ label: string; text: string } | null>(null);
  const [themeColor, setThemeColor] = useState(DEFAULT_META.themeColor);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const [storageError, setStorageError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadSnapshot()
      .then(snapshot => {
        setEntries(snapshot.entries);
        setTasks(snapshot.tasks);
        setCharacters(snapshot.characters);
        setHealth(snapshot.meta.health);
        setMorale(snapshot.meta.morale);
        setThemeColor(snapshot.meta.themeColor);
      })
      .catch(() => setStorageError('기록을 불러오지 못했습니다. 이번 세션의 내용은 저장되지 않습니다.'))
      .finally(() => setIsLoaded(true));
  }, []);

  useEffect(() => {
    if (isLoaded) saveTasks(tasks);
  }, [tasks, isLoaded]);

  useEffect(() => {
    if (isLoaded) saveCharacters(characters);
  }, [characters, isLoaded]);

  useEffect(() => {
    if (isLoaded) saveMeta({ health, morale, themeColor });
  }, [health, morale, themeColor, isLoaded]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [entries, activeTab]);

  const handleExport = async () => {
    const blob = await exportBackup();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `thought-cabinet-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = async (file: File) => {
    if (!confirm('가져오기를 하면 지금 기기에 있는 기록이 모두 대체됩니다. 계속할까요?')) return;
    try {
      const snapshot = await importBackup(file);
      setEntries(snapshot.entries);
      setTasks(snapshot.tasks);
      setCharacters(snapshot.characters);
      setHealth(snapshot.meta.health);
      setMorale(snapshot.meta.morale);
      setThemeColor(snapshot.meta.themeColor);
      setSelectedTaskIndex(null);
      setIsSettingsOpen(false);
      setNotification({ label: 'Archive Restored', text: '기록을 복원했습니다' });
      setTimeout(() => setNotification(null), 3000);
    } catch (error) {
      setStorageError(error instanceof Error ? error.message : '가져오기에 실패했습니다.');
    }
  };

  const handleTaskStatusChange = async (index: number, status: 'success' | 'failure' | 'deferred') => {
    const task = tasks[index];
    if (task.status === status) return;

    const message = status === 'success' ? '임무 성공!' : status === 'failure' ? '임무 실패...' : '임무 유예.';
    const log = { timestamp: Date.now(), message, type: status === 'deferred' ? 'update' as const : status };
    setTasks(prev => prev.map((t, i) => i === index ? { ...t, status, logs: [...t.logs, log] } : t));

    const commentary = await generateTaskCommentary(task.title, status);

    const commentaryEntry: DiaryEntry = {
      id: newId(),
      timestamp: Date.now(),
      content: `[임무 업데이트: ${task.title}]`,
      reflections: [commentary],
    };
    setEntries(prev => [...prev, commentaryEntry]);
    saveEntry(commentaryEntry);
    setNotification({ label: 'Task Updated', text: `${task.title} — ${message}` });
    setTimeout(() => setNotification(null), 3000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isGenerating) return;

    const newEntry: DiaryEntry = {
      id: newId(),
      timestamp: Date.now(),
      content: input,
      reflections: [],
    };

    setEntries(prev => [...prev, newEntry]);
    saveEntry(newEntry);
    setInput('');
    setIsGenerating(true);

    const analysis = await analyzeDiaryEntry(input);

    const analyzedEntry = { ...newEntry, reflections: analysis.reflections };
    setEntries(prev => prev.map(entry => entry.id === newEntry.id ? analyzedEntry : entry));
    saveEntry(analyzedEntry);

    // Update tasks and characters (avoid duplicates)
    if (analysis.tasks.length > 0) {
      const newTasks = analysis.tasks
        .filter(nt => !tasks.some(pt => pt.title === nt.title))
        .map(nt => ({
          ...nt,
          id: newId(),
          status: 'active' as const,
          logs: [{ timestamp: Date.now(), message: '임무가 일지에 기록되었습니다.', type: 'update' as const }]
        }));

      if (newTasks.length > 0) {
        setTasks(prev => [...prev, ...newTasks]);
        setNotification({ label: 'New Task Gained', text: newTasks[0].title });
        setTimeout(() => setNotification(null), 5000);
      }
    }

    if (analysis.characters.length > 0) {
      setCharacters(prev => {
        let updatedChars = [...prev];
        analysis.characters.forEach(nc => {
          const index = updatedChars.findIndex(pc => pc.name === nc.name);
          if (index === -1) {
            updatedChars.push({ ...nc, id: newId() });
          } else if (!updatedChars[index].description.includes(nc.description)) {
            updatedChars = updatedChars.map((pc, i) =>
              i === index ? { ...pc, description: `${pc.description}\n\n[추가 기록]: ${nc.description}` } : pc
            );
          }
        });
        return updatedChars;
      });
    }

    // Update theme color based on most frequent skill group
    if (analysis.reflections.length > 0) {
      const counts: Record<string, number> = {};
      analysis.reflections.forEach(r => {
        counts[r.color] = (counts[r.color] || 0) + 1;
      });
      const topGroup = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
      setThemeColor(`disco-${topGroup}`);
    }

    setIsGenerating(false);
  };

  return (
    <div className="h-screen flex flex-col bg-disco-bg selection:bg-disco-accent selection:text-white overflow-hidden transition-colors duration-1000" style={{ borderColor: `var(--color-${themeColor})` }}>
      {/* Header */}
      <header className="h-20 border-b border-disco-border/30 flex items-center justify-between px-6 bg-black/80 backdrop-blur-md z-50 shrink-0" style={{ borderBottomColor: `var(--color-${themeColor})20` }}>
        <div className="flex items-center gap-6">
          <button 
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="lg:hidden p-2 text-disco-text hover:text-white"
          >
            {isSidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <div className="disco-header-block" style={{ boxShadow: `8px 8px 0px var(--color-${themeColor})80` }}>
            {activeTab === 'dialogue' ? 'Dialogue' : activeTab === 'journal' ? 'Journal' : activeTab === 'tasks' ? 'Tasks' : 'Encyclopedia'}
          </div>
        </div>
        
        {/* Desktop Tabs */}
        <nav className="hidden md:flex items-center gap-1">
          <button 
            onClick={() => setActiveTab('dialogue')}
            className={`disco-tab ${activeTab === 'dialogue' ? 'active' : 'text-disco-text/60'}`}
          >
            대화 (Dialogue)
          </button>
          <button 
            onClick={() => setActiveTab('journal')}
            className={`disco-tab ${activeTab === 'journal' ? 'active' : 'text-disco-text/60'}`}
          >
            일지 (Journal)
          </button>
          <button 
            onClick={() => setActiveTab('tasks')}
            className={`disco-tab ${activeTab === 'tasks' ? 'active' : 'text-disco-text/60'}`}
          >
            할 일 (Tasks)
          </button>
          <button 
            onClick={() => setActiveTab('characters')}
            className={`disco-tab ${activeTab === 'characters' ? 'active' : 'text-disco-text/60'}`}
          >
            인물 (Encyclopedia)
          </button>
        </nav>

        <div className="flex items-center gap-2 lg:gap-6">
          <div className="hidden sm:flex items-center gap-2 px-3 py-1 border border-disco-border bg-disco-bg">
            <History size={14} className="text-disco-accent" />
            <span className="text-[10px] font-mono uppercase tracking-tighter">Day 12: 숙취</span>
          </div>
          <button onClick={() => setIsSettingsOpen(true)} className="p-2 text-disco-text hover:text-white transition-colors">
            <Settings size={20} />
          </button>
        </div>
      </header>

      <main className="flex-1 flex overflow-hidden relative">
        {/* Mobile Sidebar Overlay */}
        <AnimatePresence>
          {isSidebarOpen && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsSidebarOpen(false)}
              className="fixed inset-0 bg-black/60 z-40 lg:hidden"
            />
          )}
        </AnimatePresence>

        {/* Left Sidebar - Portrait & Skills */}
        <aside className={`
          fixed lg:static inset-y-0 left-0 w-80 border-r border-disco-border/20 flex flex-col p-8 gap-8 bg-black/60 backdrop-blur-xl z-50 transition-transform duration-300 lg:translate-x-0
          ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        `}>
          <div className="space-y-6">
            <div className="disco-frame p-1">
              <div className="disco-frame-inner aspect-[3/4] bg-disco-surface relative overflow-hidden">
                <img 
                  src="https://picsum.photos/seed/detective/400/533" 
                  alt="Portrait" 
                  className="w-full h-full object-cover grayscale contrast-125 opacity-80 mix-blend-luminosity"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent opacity-80" />
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex justify-between items-end">
                <h2 className="text-2xl font-serif font-black text-white leading-none">해리 드 부아</h2>
                <span className="text-[10px] font-mono text-disco-accent uppercase tracking-widest">Lv. 12</span>
              </div>
              
              <div className="space-y-3">
                <div className="space-y-1">
                  <div className="flex justify-between text-[10px] font-mono uppercase tracking-widest text-disco-health">
                    <span>Health</span>
                    <span>{health} / 3</span>
                  </div>
                  <div className="stat-bar-bg">
                    <div className="stat-bar-fill bg-disco-health" style={{ width: `${(health/3)*100}%` }} />
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-[10px] font-mono uppercase tracking-widest text-disco-morale">
                    <span>Morale</span>
                    <span>{morale} / 3</span>
                  </div>
                  <div className="stat-bar-bg">
                    <div className="stat-bar-fill bg-disco-morale" style={{ width: `${(morale/3)*100}%` }} />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto pr-2 space-y-6 custom-scrollbar">
            <div className="grid grid-cols-4 gap-2">
              {[
                { label: 'INT', val: 3, color: 'text-disco-intellect' },
                { label: 'PSY', val: 2, color: 'text-disco-psyche' },
                { label: 'FYS', val: 3, color: 'text-disco-physique' },
                { label: 'MOT', val: 5, color: 'text-disco-motorics' }
              ].map((attr, i) => (
                <div key={i} className="bg-disco-surface/50 border border-disco-border/30 p-2 text-center">
                  <div className={`text-[8px] font-mono uppercase ${attr.color}`}>{attr.label}</div>
                  <div className="text-xl font-serif font-black text-white">{attr.val}</div>
                </div>
              ))}
            </div>

            <div className="space-y-3">
              <h3 className="text-[10px] font-mono uppercase tracking-[0.3em] text-disco-text/30">Active Skills</h3>
              <div className="space-y-1">
                {SKILLS.map((skill) => (
                  <div key={skill.name} className="flex items-center justify-between py-1 border-b border-disco-border/5 hover:bg-white/5 px-2 transition-colors cursor-help group">
                    <div className="flex items-center gap-2">
                      <skill.icon size={10} className={`${skill.color} opacity-40 group-hover:opacity-100 transition-opacity`} />
                      <span className={`text-[9px] font-bold uppercase tracking-wider ${skill.color} opacity-60 group-hover:opacity-100 transition-opacity`}>{skill.name.split(' ')[0]}</span>
                    </div>
                    <span className="text-[9px] font-mono text-disco-text/20">6</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </aside>

        {/* Center Content */}
        <section className="flex-1 flex flex-col relative bg-[url('https://www.transparenttextures.com/patterns/dark-matter.png')] overflow-hidden">
          <div 
            ref={scrollRef}
            className="flex-1 overflow-y-auto p-4 lg:p-8 space-y-8 lg:space-y-12 scroll-smooth custom-scrollbar"
          >
            <AnimatePresence mode="wait">
              {activeTab === 'dialogue' && (
                <motion.div 
                  key="dialogue"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-8 lg:space-y-12"
                >
                  {entries.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center space-y-4 opacity-20 py-20">
                      <Book size={64} className="text-disco-text" />
                      <p className="font-serif italic text-xl">페이지가 비어 있습니다. 세상은 당신의 거짓말을 기다리고 있습니다.</p>
                    </div>
                  ) : (
                    <div className="space-y-8 max-w-2xl mx-auto">
                      {/* Show only the last entry in the Dialogue tab for focus */}
                      {entries.slice(-1).map((entry) => (
                        <div key={entry.id} className="space-y-8">
                          <div className="flex gap-6">
                            <div className="w-16 h-16 shrink-0 disco-frame p-0.5">
                              <div className="disco-frame-inner w-full h-full bg-disco-surface overflow-hidden">
                                <img src="https://picsum.photos/seed/harry/100/100" className="w-full h-full object-cover grayscale" referrerPolicy="no-referrer" />
                              </div>
                            </div>
                            <div className="flex-1">
                              <div className="dialogue-name">당신 (YOU)</div>
                              <div className="dialogue-stream text-white">"{entry.content}"</div>
                            </div>
                          </div>

                          {entry.reflections.map((reflection, idx) => (
                            <motion.div 
                              key={idx}
                              initial={{ opacity: 0, x: 20 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: idx * 0.1 }}
                              className="flex gap-6"
                            >
                              <div className="w-16 h-16 shrink-0 disco-frame p-0.5">
                                <div className={`disco-frame-inner w-full h-full bg-disco-${reflection.color} overflow-hidden`}>
                                  <img src={`https://picsum.photos/seed/${reflection.skill}/100/100`} className="w-full h-full object-cover grayscale mix-blend-multiply opacity-90" referrerPolicy="no-referrer" />
                                </div>
                              </div>
                              <div className="flex-1">
                                <div className={`dialogue-name text-disco-${reflection.color}`}>{reflection.skill}</div>
                                <div className={`dialogue-stream italic text-disco-${reflection.color}`}>
                                  {reflection.text.includes('[') && (
                                    <span className="skill-check bg-white/10 text-white/60 rounded-sm">
                                      {reflection.text.match(/\[(.*?)\]/)?.[0]}
                                    </span>
                                  )}
                                  {reflection.text.replace(/\[.*?\]/, '')}
                                </div>
                              </div>
                            </motion.div>
                          ))}
                        </div>
                      ))}
                    </div>
                  )}
                  {isGenerating && (
                    <div className="max-w-3xl mx-auto pl-8 lg:pl-12">
                      <motion.div 
                        animate={{ opacity: [0.3, 0.6, 0.3] }}
                        transition={{ repeat: Infinity, duration: 1.5 }}
                        className="flex gap-4"
                      >
                        <div className="w-8 h-8 lg:w-10 lg:h-10 shrink-0 bg-disco-surface border border-disco-border flex items-center justify-center">
                          <Sparkles size={18} className="text-disco-accent" />
                        </div>
                        <div className="space-y-1">
                          <p className="skill-label text-disco-accent">생각 중...</p>
                          <div className="h-4 w-32 lg:w-48 bg-disco-surface animate-pulse" />
                        </div>
                      </motion.div>
                    </div>
                  )}
                </motion.div>
              )}

              {activeTab === 'journal' && (
                <motion.div 
                  key="journal"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="space-y-8 lg:space-y-12 max-w-3xl mx-auto"
                >
                  <h2 className="text-2xl font-serif font-bold text-white border-b border-disco-border pb-2">과거의 기록</h2>
                  {entries.map((entry) => (
                    <div key={entry.id} className="space-y-8">
                      <div className="flex gap-6">
                        <div className="w-16 h-16 shrink-0 disco-frame p-0.5">
                          <div className="disco-frame-inner w-full h-full bg-disco-surface overflow-hidden">
                            <img src="https://picsum.photos/seed/harry/100/100" className="w-full h-full object-cover grayscale" referrerPolicy="no-referrer" />
                          </div>
                        </div>
                        <div className="flex-1">
                          <div className="flex justify-between items-center mb-1">
                            <div className="dialogue-name">당신 (YOU)</div>
                            <span className="text-[10px] font-mono text-disco-text/40">{new Date(entry.timestamp).toLocaleString()}</span>
                          </div>
                          <div className="dialogue-stream text-white">"{entry.content}"</div>
                        </div>
                      </div>

                      {entry.reflections.map((reflection, idx) => (
                        <div key={idx} className="flex gap-6">
                          <div className="w-16 h-16 shrink-0 disco-frame p-0.5">
                            <div className={`disco-frame-inner w-full h-full bg-disco-${reflection.color} overflow-hidden`}>
                              <img src={`https://picsum.photos/seed/${reflection.skill}/100/100`} className="w-full h-full object-cover grayscale mix-blend-multiply opacity-90" referrerPolicy="no-referrer" />
                            </div>
                          </div>
                          <div className="flex-1">
                            <div className={`dialogue-name text-disco-${reflection.color}`}>{reflection.skill}</div>
                            <div className={`dialogue-stream italic text-disco-${reflection.color}`}>
                              {reflection.text.includes('[') && (
                                <span className="skill-check bg-white/10 text-white/60 rounded-sm">
                                  {reflection.text.match(/\[(.*?)\]/)?.[0]}
                                </span>
                              )}
                              {reflection.text.replace(/\[.*?\]/, '')}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ))}
                </motion.div>
              )}

              {activeTab === 'tasks' && (
                <motion.div 
                  key="tasks"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="h-full flex gap-8 p-8 overflow-hidden"
                >
                  {/* Task List */}
                  <div className="w-72 border-r border-disco-border/20 pr-8 flex flex-col gap-6">
                    <div className="text-3xl font-serif font-black text-white uppercase tracking-tighter">Journal</div>
                    <div className="flex-1 overflow-y-auto custom-scrollbar space-y-2">
                      {tasks.length === 0 ? (
                        <p className="text-disco-text/30 italic text-sm">기록된 임무가 없습니다.</p>
                      ) : (
                        tasks.map((task, i) => (
                          <button 
                            key={task.id}
                            onClick={() => setSelectedTaskIndex(i)}
                            className={`w-full text-left px-4 py-3 font-serif text-lg transition-all relative group ${selectedTaskIndex === i ? 'bg-white text-black' : 'text-white/60 hover:text-white hover:bg-white/5'}`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="truncate">{task.title}</span>
                              {task.status === 'success' && <CheckCircle2 size={14} className="text-green-500" />}
                              {task.status === 'failure' && <AlertCircle size={14} className="text-red-500" />}
                            </div>
                          </button>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Task Details */}
                  <div className="flex-1 overflow-y-auto custom-scrollbar pr-4">
                    {selectedTaskIndex !== null && tasks[selectedTaskIndex] ? (
                      <div className="space-y-8 max-w-2xl">
                        <div className="space-y-4">
                          <div className="bg-black p-4 inline-block">
                            <h2 className="text-3xl font-serif font-black text-white uppercase">{tasks[selectedTaskIndex].title}</h2>
                          </div>
                          
                          <div className="flex gap-4">
                            <button 
                              onClick={() => handleTaskStatusChange(selectedTaskIndex, 'success')}
                              className={`px-4 py-1 text-[10px] font-mono uppercase tracking-widest border ${tasks[selectedTaskIndex].status === 'success' ? 'bg-green-500 text-black border-green-500' : 'border-green-500/50 text-green-500 hover:bg-green-500/10'}`}
                            >
                              Success
                            </button>
                            <button 
                              onClick={() => handleTaskStatusChange(selectedTaskIndex, 'failure')}
                              className={`px-4 py-1 text-[10px] font-mono uppercase tracking-widest border ${tasks[selectedTaskIndex].status === 'failure' ? 'bg-red-500 text-black border-red-500' : 'border-red-500/50 text-red-500 hover:bg-red-500/10'}`}
                            >
                              Failure
                            </button>
                            <button 
                              onClick={() => handleTaskStatusChange(selectedTaskIndex, 'deferred')}
                              className={`px-4 py-1 text-[10px] font-mono uppercase tracking-widest border ${tasks[selectedTaskIndex].status === 'deferred' ? 'bg-disco-thought text-black border-disco-thought' : 'border-disco-thought/50 text-disco-thought hover:bg-disco-thought/10'}`}
                            >
                              Deferred
                            </button>
                          </div>
                        </div>

                        <div className="space-y-6">
                          <div className="bg-white/5 p-6 border border-disco-border/20">
                            <p className="dialogue-stream text-white/80 leading-relaxed mb-6">
                              {tasks[selectedTaskIndex].description}
                            </p>
                            
                            <div className="space-y-4">
                              <h4 className="text-[10px] font-mono uppercase tracking-[0.3em] text-disco-accent">Sub-Tasks</h4>
                              <div className="space-y-2">
                                {tasks[selectedTaskIndex].subTasks.map((st, si) => (
                                  <div 
                                    key={si} 
                                    className="flex items-center gap-3 group cursor-pointer"
                                    onClick={() => setTasks(prev => prev.map((t, ti) => ti !== selectedTaskIndex ? t : {
                                      ...t,
                                      subTasks: t.subTasks.map((sub, subIndex) => subIndex !== si ? sub : {
                                        ...sub,
                                        status: sub.status === 'success' ? 'active' : 'success',
                                      }),
                                    }))}
                                  >
                                    {st.status === 'success' ? <CheckCircle2 size={16} className="text-disco-accent" /> : <Circle size={16} className="text-disco-text/20 group-hover:text-disco-accent/50" />}
                                    <span className={`font-serif text-lg ${st.status === 'success' ? 'text-disco-text/40 line-through' : 'text-white'}`}>{st.title}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>

                          <div className="space-y-4">
                            <h4 className="text-[10px] font-mono uppercase tracking-[0.3em] text-disco-text/30">Quest Log</h4>
                            <div className="space-y-3">
                              {tasks[selectedTaskIndex].logs.map((log, li) => (
                                <div key={li} className="flex gap-4 text-[11px]">
                                  <span className="font-mono text-disco-text/20 shrink-0">{new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                  <span className={`font-serif ${log.type === 'success' ? 'text-green-500' : log.type === 'failure' ? 'text-red-500' : 'text-disco-text/60'}`}>
                                    {log.message}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="h-full flex items-center justify-center opacity-10">
                        <ListTodo size={120} />
                      </div>
                    )}
                  </div>
                </motion.div>
              )}

              {activeTab === 'characters' && (
                <motion.div 
                  key="characters"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="h-full p-12 overflow-y-auto"
                >
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-12 justify-items-center">
                    {characters.length === 0 ? (
                      <div className="col-span-full opacity-10 flex flex-col items-center gap-4">
                        <Users size={80} />
                        <p className="font-serif italic text-xl">만난 인물이 없습니다.</p>
                      </div>
                    ) : (
                      characters.map((char, i) => (
                        <div key={char.id} className="group relative" onClick={() => setSelectedCharacter({ index: i, char: { ...char } })}>
                          <div className="thought-diamond">
                            <div className="thought-diamond-inner">
                              <User size={32} className="text-disco-text/40 group-hover:text-disco-accent transition-colors" />
                            </div>
                          </div>
                          <div className="absolute top-full left-1/2 -translate-x-1/2 mt-4 text-center w-32">
                            <h4 className="text-[10px] font-mono font-bold uppercase tracking-widest text-white mb-1">{char.name}</h4>
                            <p className="text-[8px] text-disco-text/40 leading-tight line-clamp-2">{char.description}</p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Input Area (Only for Dialogue Tab) */}
          {activeTab === 'dialogue' && (
            <div className="p-8 border-t border-disco-border/10 bg-black/40 backdrop-blur-xl shrink-0">
              <form onSubmit={handleSubmit} className="max-w-2xl mx-auto flex gap-4 items-end">
                <div className="flex-1 relative">
                  <textarea
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="침묵은 금이지만, 여기서는 죽음일 뿐입니다..."
                    className="w-full bg-transparent border-b-2 border-disco-border/30 p-2 font-serif text-xl text-white focus:outline-none focus:border-disco-accent transition-all resize-none min-h-[40px] max-h-[200px]"
                    rows={1}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSubmit(e);
                      }
                    }}
                  />
                </div>
                <button 
                  type="submit"
                  disabled={!input.trim() || isGenerating}
                  className="painterly-btn"
                >
                  {isGenerating ? 'Thinking...' : 'Continue'}
                </button>
              </form>
            </div>
          )}
        </section>

        {/* Right Sidebar - Thought Cabinet (Desktop Only) */}
        <aside className="w-80 border-l border-disco-border p-6 space-y-8 bg-disco-surface/30 hidden xl:flex flex-col">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="skill-label text-disco-text/40">사고 캐비닛 (Thought Cabinet)</h3>
              <Lightbulb size={14} className="text-disco-thought" />
            </div>
            <div className="space-y-3">
              <div className="p-4 border border-disco-thought/30 bg-disco-thought/5 space-y-2 group cursor-pointer hover:bg-disco-thought/10 transition-colors">
                <h4 className="text-xs font-bold text-disco-thought uppercase tracking-wider">15번째 무관심</h4>
                <p className="text-[11px] text-disco-text/70 leading-relaxed italic">"세상의 무게가 담배 재처럼 가벼워지는 마음의 상태."</p>
                <div className="h-1 w-full bg-disco-border overflow-hidden">
                  <div className="h-full bg-disco-thought w-2/3" />
                </div>
                <p className="text-[9px] font-mono text-disco-thought/50 uppercase">내재화 중: 4시간 12분 남음</p>
              </div>
            </div>
          </div>
        </aside>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden h-16 border-t border-disco-border bg-disco-surface flex items-center justify-around px-2 shrink-0">
        <button 
          onClick={() => setActiveTab('dialogue')}
          className={`mobile-nav-item ${activeTab === 'dialogue' ? 'active' : ''}`}
        >
          <MessageSquare size={20} />
          <span>대화</span>
        </button>
        <button 
          onClick={() => setActiveTab('journal')}
          className={`mobile-nav-item ${activeTab === 'journal' ? 'active' : ''}`}
        >
          <Book size={20} />
          <span>일지</span>
        </button>
        <button 
          onClick={() => setActiveTab('tasks')}
          className={`mobile-nav-item ${activeTab === 'tasks' ? 'active' : ''}`}
        >
          <ListTodo size={20} />
          <span>할 일</span>
        </button>
        <button 
          onClick={() => setActiveTab('characters')}
          className={`mobile-nav-item ${activeTab === 'characters' ? 'active' : ''}`}
        >
          <Users size={20} />
          <span>인물</span>
        </button>
      </nav>

      {/* Character Edit Modal */}
      <AnimatePresence>
        {selectedCharacter && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedCharacter(null)}
              className="absolute inset-0 bg-black/80 backdrop-blur-md"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative w-full max-w-lg bg-disco-surface border border-disco-border p-8 space-y-6 shadow-2xl"
            >
              <div className="flex justify-between items-start">
                <div className="disco-header-block">Encyclopedia</div>
                <button onClick={() => setSelectedCharacter(null)} className="text-disco-text/40 hover:text-white">
                  <X size={24} />
                </button>
              </div>

              <div className="flex gap-8">
                <div className="thought-diamond shrink-0">
                  <div className="thought-diamond-inner">
                    <User size={48} className="text-disco-accent" />
                  </div>
                </div>
                <div className="flex-1 space-y-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono text-disco-accent uppercase tracking-widest">Name</label>
                    <input 
                      type="text" 
                      value={selectedCharacter.char.name}
                      onChange={(e) => setSelectedCharacter({ ...selectedCharacter, char: { ...selectedCharacter.char, name: e.target.value } })}
                      className="w-full bg-black/40 border-b border-disco-border/50 p-2 font-serif text-2xl text-white focus:outline-none focus:border-disco-accent"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono text-disco-accent uppercase tracking-widest">Description</label>
                    <textarea 
                      value={selectedCharacter.char.description}
                      onChange={(e) => setSelectedCharacter({ ...selectedCharacter, char: { ...selectedCharacter.char, description: e.target.value } })}
                      className="w-full bg-black/40 border border-disco-border/50 p-3 font-serif text-lg text-disco-text focus:outline-none focus:border-disco-accent min-h-[150px] resize-none"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-4">
                <button 
                  onClick={() => {
                    const newChars = [...characters];
                    newChars.splice(selectedCharacter.index, 1);
                    setCharacters(newChars);
                    setSelectedCharacter(null);
                  }}
                  className="flex items-center gap-2 px-4 py-2 text-[10px] font-mono uppercase tracking-widest text-red-500 hover:bg-red-500/10 transition-colors"
                >
                  <Trash2 size={14} />
                  Delete
                </button>
                <button 
                  onClick={() => {
                    const newChars = [...characters];
                    newChars[selectedCharacter.index] = selectedCharacter.char;
                    setCharacters(newChars);
                    setSelectedCharacter(null);
                  }}
                  className="painterly-btn flex items-center gap-2"
                >
                  <Save size={14} />
                  Save Changes
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Settings / Backup Modal */}
      <AnimatePresence>
        {isSettingsOpen && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsSettingsOpen(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-md"
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative w-full max-w-md bg-disco-surface border border-disco-border p-8 space-y-8 shadow-2xl"
            >
              <div className="flex justify-between items-start">
                <div className="disco-header-block">Archive</div>
                <button onClick={() => setIsSettingsOpen(false)} className="text-disco-text/40 hover:text-white">
                  <X size={24} />
                </button>
              </div>

              <div className="space-y-2">
                <p className="font-serif text-lg text-white/80 leading-relaxed">
                  수첩은 이 기기 안에만 남습니다. 세상은 당신의 기록에 관심이 없습니다.
                </p>
                <p className="text-[11px] font-mono text-disco-text/40 uppercase tracking-widest">
                  일지 {entries.length} · 임무 {tasks.length} · 인물 {characters.length}
                </p>
              </div>

              <div className="flex flex-col gap-3">
                <button onClick={handleExport} className="painterly-btn flex items-center justify-center gap-2">
                  <Download size={14} />
                  기록 내보내기
                </button>
                <button
                  onClick={() => importInputRef.current?.click()}
                  className="flex items-center justify-center gap-2 px-6 py-2 border border-disco-border text-[10px] font-mono uppercase tracking-widest text-disco-text hover:border-disco-accent hover:text-disco-accent transition-colors"
                >
                  <Upload size={14} />
                  기록 가져오기
                </button>
                <input
                  ref={importInputRef}
                  type="file"
                  accept="application/json"
                  className="hidden"
                  onChange={e => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (file) handleImport(file);
                  }}
                />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Storage Error Banner */}
      <AnimatePresence>
        {storageError && (
          <motion.div
            initial={{ y: -40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -40, opacity: 0 }}
            className="fixed top-24 left-1/2 -translate-x-1/2 z-[300] w-full max-w-md px-4"
          >
            <div className="bg-black/95 border border-red-500/60 px-6 py-4 flex items-center gap-4">
              <AlertCircle size={18} className="text-red-500 shrink-0" />
              <p className="flex-1 text-[12px] font-serif text-white/80">{storageError}</p>
              <button onClick={() => setStorageError(null)} className="text-disco-text/40 hover:text-white">
                <X size={16} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Notification Overlay */}
      <AnimatePresence>
        {notification && (
          <motion.div 
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[100] w-full max-w-md px-4"
          >
            <div className="bg-black/90 border-y-2 border-disco-accent py-4 px-8 text-center shadow-[0_0_30px_rgba(255,77,0,0.3)]">
              <div className="flex items-center justify-center gap-4">
                <div className="w-10 h-10 bg-white flex items-center justify-center">
                  <Book size={20} className="text-black" />
                </div>
                <div className="text-left">
                  <div className="text-[10px] font-mono text-disco-accent uppercase tracking-[0.3em]">{notification.label}</div>
                  <div className="text-lg font-serif font-black text-white uppercase">{notification.text}</div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
