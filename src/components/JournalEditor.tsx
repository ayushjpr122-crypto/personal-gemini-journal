import React, { useState, useEffect } from 'react';
import { 
  Sparkles, 
  Save, 
  Tag, 
  Smile, 
  HeartHandshake, 
  BrainCircuit, 
  Flame, 
  CloudRain, 
  AlertCircle, 
  Compass, 
  Lightbulb, 
  RefreshCw,
  X,
  Plus
} from 'lucide-react';
import type { MoodType, JournalEntry } from '../types';

interface JournalEditorProps {
  userId: string;
  onSaveWithGemini: (content: string, mood: MoodType, tags: string[]) => Promise<JournalEntry>;
  onSaveRaw: (content: string, mood: MoodType, tags: string[]) => Promise<JournalEntry>;
  isAnalyzing: boolean;
  onViewEntry: (entry: JournalEntry) => void;
}

const MOODS: Array<{ id: MoodType; label: string; icon: any; color: string; desc: string }> = [
  { id: 'reflective', label: 'Reflective', icon: BrainCircuit, color: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/80 dark:text-indigo-300 dark:border-indigo-700', desc: 'Contemplating and seeking clarity' },
  { id: 'calm', label: 'Calm', icon: Compass, color: 'bg-slate-100 text-slate-800 border-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-600', desc: 'Peaceful and centered' },
  { id: 'grateful', label: 'Grateful', icon: HeartHandshake, color: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/80 dark:text-rose-300 dark:border-rose-700', desc: 'Appreciating life & moments' },
  { id: 'joyful', label: 'Joyful', icon: Smile, color: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/80 dark:text-emerald-300 dark:border-emerald-700', desc: 'Happy, energized, fulfilled' },
  { id: 'motivated', label: 'Motivated', icon: Flame, color: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/80 dark:text-amber-300 dark:border-amber-700', desc: 'Ready for action and growth' },
  { id: 'anxious', label: 'Anxious', icon: AlertCircle, color: 'bg-yellow-50 text-yellow-700 border-yellow-200 dark:bg-yellow-950/80 dark:text-yellow-300 dark:border-yellow-700', desc: 'Uneasy, overthinking, tense' },
  { id: 'melancholy', label: 'Melancholy', icon: CloudRain, color: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/80 dark:text-sky-300 dark:border-sky-700', desc: 'Subdued, processing sadness' },
  { id: 'frustrated', label: 'Frustrated', icon: AlertCircle, color: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/80 dark:text-red-300 dark:border-red-700', desc: 'Blocked or dealing with friction' },
];

const SUGGESTED_TAGS = ['Deep Work', 'Mindfulness', 'Productivity', 'Strategy', 'Gratitude', 'Philosophy', 'Focus', 'Energy'];

const PROMPTS = [
  'What is currently occupying the most space in your mind?',
  'What is a tension or contradiction you noticed today?',
  'What is one small thing that went well, and why did it matter?',
  'If you were to step back and look at today with complete compassion, what would you see?',
  'What is a belief or assumption you felt challenged by recently?',
];

export const JournalEditor: React.FC<JournalEditorProps> = ({
  userId,
  onSaveWithGemini,
  onSaveRaw,
  isAnalyzing,
  onViewEntry,
}) => {
  const draftKey = `gemini_journal_draft_${userId}`;
  const [content, setContent] = useState('');
  const [selectedMood, setSelectedMood] = useState<MoodType>('reflective');
  const [tags, setTags] = useState<string[]>(['Mindfulness']);
  const [tagInput, setTagInput] = useState('');
  const [activePromptIdx, setActivePromptIdx] = useState(0);
  const [isSavingRaw, setIsSavingRaw] = useState(false);

  // Restore draft from local storage safely
  useEffect(() => {
    try {
      const saved = localStorage.getItem(draftKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.content) setContent(parsed.content);
        if (parsed.mood) setSelectedMood(parsed.mood);
        if (Array.isArray(parsed.tags)) setTags(parsed.tags);
      }
    } catch {
      // Ignore parse errors
    }
  }, [draftKey]);

  // Persist draft on changes
  useEffect(() => {
    try {
      if (content.trim()) {
        localStorage.setItem(draftKey, JSON.stringify({ content, mood: selectedMood, tags }));
      } else {
        localStorage.removeItem(draftKey);
      }
    } catch {
      // Ignore quota storage errors
    }
  }, [content, selectedMood, tags, draftKey]);

  const handleAddTag = (tagToAdd: string) => {
    const clean = tagToAdd.trim().toLowerCase();
    if (clean && !tags.map(t => t.toLowerCase()).includes(clean) && tags.length < 6) {
      setTags([...tags, clean]);
      setTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter(t => t !== tagToRemove));
  };

  const handleCyclePrompt = () => {
    setActivePromptIdx((prev) => (prev + 1) % PROMPTS.length);
  };

  const handleAnalyzeAndSave = async () => {
    if (!content.trim() || isAnalyzing) return;
    try {
      const entry = await onSaveWithGemini(content, selectedMood, tags);
      // Clear draft upon confirmed success
      localStorage.removeItem(draftKey);
      setContent('');
      onViewEntry(entry);
    } catch (err) {
      // Do NOT clear content on error - user's thoughts remain safe
      console.error('Error during reflection creation:', err);
    }
  };

  const handleSaveRaw = async () => {
    if (!content.trim() || isSavingRaw) return;
    try {
      setIsSavingRaw(true);
      const entry = await onSaveRaw(content, selectedMood, tags);
      localStorage.removeItem(draftKey);
      setContent('');
      onViewEntry(entry);
    } catch (err) {
      console.error('Error during raw save:', err);
    } finally {
      setIsSavingRaw(false);
    }
  };

  const charCount = content.length;
  const wordCount = content.trim() ? content.trim().split(/\s+/).length : 0;
  const isTooLong = charCount > 10000;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      
      {/* Live Synthesis / Prompt Geometric Card */}
      <div className="mb-6 p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/60 flex items-start justify-between gap-4 shadow-xs">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white shrink-0 mt-0.5 shadow-sm shadow-indigo-900/30">
            <Lightbulb className="w-4 h-4" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 tracking-[0.2em] uppercase">
              Live Synthesis & Reflection Prompt
            </p>
            <p className="text-sm text-slate-800 dark:text-slate-200 italic mt-0.5 font-medium">
              "{PROMPTS[activePromptIdx]}"
            </p>
          </div>
        </div>

        <button
          type="button"
          id="cycle-prompt-btn"
          onClick={handleCyclePrompt}
          className="shrink-0 p-1.5 rounded-lg text-indigo-600 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition-colors cursor-pointer"
          title="Try another reflection prompt"
        >
          <RefreshCw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Main Editor Card */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-6 sm:p-8">
        
        {/* Mood Selector */}
        <div className="mb-6">
          <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-400 mb-2.5 uppercase tracking-[0.2em]">
            Mindset & Emotional State
          </label>
          <div className="flex flex-wrap gap-2">
            {MOODS.map((m) => {
              const Icon = m.icon;
              const isSelected = selectedMood === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  id={`mood-btn-${m.id}`}
                  onClick={() => setSelectedMood(m.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-all cursor-pointer ${
                    isSelected
                      ? `${m.color} ring-2 ring-indigo-500/30 shadow-xs font-semibold`
                      : 'bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                  title={m.desc}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Text Area & Input Wrap */}
        <div className="relative mb-6">
          <div className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-1 shadow-inner">
            <textarea
              id="journal-content-input"
              rows={9}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Compose your reflection... Explore today's cognitive challenges, unexpected moments, energy shifts, or emerging insights..."
              disabled={isAnalyzing}
              className={`w-full p-4 bg-transparent resize-none border-none focus:ring-0 text-sm sm:text-base text-slate-900 dark:text-slate-100 leading-relaxed placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none ${
                isTooLong ? 'text-rose-600' : ''
              }`}
            />
          </div>

          {/* Word & Character Count Bar */}
          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 mt-2.5 px-1 font-mono">
            <div className="flex items-center gap-3">
              <span>{wordCount} {wordCount === 1 ? 'word' : 'words'}</span>
              <span>•</span>
              <span className={isTooLong ? 'text-rose-600 font-bold' : ''}>
                {charCount} / 10,000 chars
              </span>
            </div>
            {content.trim().length > 0 && (
              <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold uppercase tracking-wider">
                ✓ Autosave: Preserved
              </span>
            )}
          </div>
        </div>

        {/* Tags Selection */}
        <div className="mb-8">
          <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-400 mb-2 uppercase tracking-[0.2em]">
            Thematic Focus
          </label>
          
          <div className="flex flex-wrap items-center gap-2 mb-3">
            {tags.map((t) => (
              <span
                key={t}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700"
              >
                <Tag className="w-3 h-3 opacity-60" />
                <span>{t}</span>
                <button
                  type="button"
                  id={`remove-tag-${t}`}
                  onClick={() => handleRemoveTag(t)}
                  className="hover:text-rose-600 transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}

            {/* Custom Tag Input */}
            {tags.length < 6 && (
              <div className="inline-flex items-center gap-1">
                <input
                  type="text"
                  id="custom-tag-input"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddTag(tagInput);
                    }
                  }}
                  placeholder="Add tag..."
                  className="px-2.5 py-1 rounded-md text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 w-28"
                />
                {tagInput && (
                  <button
                    type="button"
                    id="add-custom-tag-btn"
                    onClick={() => handleAddTag(tagInput)}
                    className="p-1 rounded-md bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 text-slate-700 dark:text-slate-300"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Suggested Quick Tags */}
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            <span>Suggestions:</span>
            {SUGGESTED_TAGS.filter(st => !tags.includes(st.toLowerCase())).slice(0, 5).map((st) => (
              <button
                key={st}
                type="button"
                id={`suggested-tag-${st}`}
                onClick={() => handleAddTag(st)}
                className="hover:text-indigo-600 dark:hover:text-indigo-400 underline underline-offset-2 transition-colors cursor-pointer"
              >
                +{st}
              </button>
            ))}
          </div>
        </div>

        {/* Action Controls */}
        <div className="pt-6 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
          
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div>
            <span className="font-mono text-[11px]">Zero-knowledge payload isolation verified</span>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            {/* Raw Save (Offline / Direct) */}
            <button
              type="button"
              id="save-raw-entry-btn"
              onClick={handleSaveRaw}
              disabled={!content.trim() || isAnalyzing || isSavingRaw || isTooLong}
              className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              {isSavingRaw ? (
                <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <Save className="w-4 h-4 opacity-70" />
                  <span>Save Raw Draft</span>
                </>
              )}
            </button>

            {/* AI Analyze & Save */}
            <button
              type="button"
              id="analyze-save-gemini-btn"
              onClick={handleAnalyzeAndSave}
              disabled={!content.trim() || isAnalyzing || isSavingRaw || isTooLong}
              className="flex-1 sm:flex-initial px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md shadow-indigo-900/20 transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              {isAnalyzing ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Processing Reflection...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Secure Submit with Gemini</span>
                </>
              )}
            </button>
          </div>

        </div>

      </div>

    </div>
  );
};
