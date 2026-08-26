import React, { useMemo } from 'react';
import { 
  BarChart3, 
  Sparkles, 
  BrainCircuit, 
  Flame, 
  MessageSquare, 
  Calendar, 
  Tag, 
  Smile, 
  HeartHandshake, 
  Compass, 
  AlertCircle, 
  CloudRain,
  TrendingUp
} from 'lucide-react';
import type { JournalEntry, MoodType } from '../types';

interface JournalInsightsProps {
  entries: JournalEntry[];
  onSelectMoodFilter: (mood: MoodType) => void;
}

const MOOD_COLORS: Record<MoodType, { bg: string; text: string; bar: string }> = {
  reflective: { bg: 'bg-amber-100 dark:bg-amber-950/60', text: 'text-amber-800 dark:text-amber-300', bar: 'bg-amber-500' },
  calm: { bg: 'bg-teal-100 dark:bg-teal-950/60', text: 'text-teal-800 dark:text-teal-300', bar: 'bg-teal-500' },
  grateful: { bg: 'bg-rose-100 dark:bg-rose-950/60', text: 'text-rose-800 dark:text-rose-300', bar: 'bg-rose-500' },
  joyful: { bg: 'bg-emerald-100 dark:bg-emerald-950/60', text: 'text-emerald-800 dark:text-emerald-300', bar: 'bg-emerald-500' },
  motivated: { bg: 'bg-orange-100 dark:bg-orange-950/60', text: 'text-orange-800 dark:text-orange-300', bar: 'bg-orange-500' },
  anxious: { bg: 'bg-yellow-100 dark:bg-yellow-950/60', text: 'text-yellow-800 dark:text-yellow-300', bar: 'bg-yellow-500' },
  melancholy: { bg: 'bg-blue-100 dark:bg-blue-950/60', text: 'text-blue-800 dark:text-blue-300', bar: 'bg-blue-500' },
  frustrated: { bg: 'bg-red-100 dark:bg-red-950/60', text: 'text-red-800 dark:text-red-300', bar: 'bg-red-500' },
  neutral: { bg: 'bg-stone-100 dark:bg-stone-800', text: 'text-stone-800 dark:text-stone-300', bar: 'bg-stone-500' },
};

export const JournalInsights: React.FC<JournalInsightsProps> = ({
  entries,
  onSelectMoodFilter,
}) => {
  // Aggregate stats
  const totalEntries = entries.length;
  const totalTurns = entries.reduce((acc, curr) => acc + (curr.turnCount || 0), 0);
  const totalWords = entries.reduce((acc, curr) => {
    return acc + (curr.originalContent ? curr.originalContent.split(/\s+/).filter(Boolean).length : 0);
  }, 0);
  const avgWords = totalEntries > 0 ? Math.round(totalWords / totalEntries) : 0;

  // Mood counts
  const moodDistribution = useMemo(() => {
    const counts: Partial<Record<MoodType, number>> = {};
    entries.forEach((e) => {
      counts[e.mood] = (counts[e.mood] || 0) + 1;
    });
    return Object.entries(counts).map(([mood, count]) => ({
      mood: mood as MoodType,
      count: count || 0,
      percentage: totalEntries > 0 ? Math.round(((count || 0) / totalEntries) * 100) : 0,
    })).sort((a, b) => b.count - a.count);
  }, [entries, totalEntries]);

  // Top tags
  const topTags = useMemo(() => {
    const counts: Record<string, number> = {};
    entries.forEach((e) => {
      e.tags?.forEach((t) => {
        const clean = t.toLowerCase();
        counts[clean] = (counts[clean] || 0) + 1;
      });
    });
    return Object.entries(counts)
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }, [entries]);

  // Most common mood
  const dominantMood = moodDistribution[0]?.mood || 'reflective';

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
          Mindful Analytics & Growth Insights
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
          Patterns, emotional trends, and thematic reflections across your journal entries.
        </p>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
          <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 text-[10px] font-bold uppercase tracking-wider mb-2">
            <Calendar className="w-3.5 h-3.5" />
            <span>Reflections</span>
          </div>
          <p className="text-3xl font-bold text-slate-900 dark:text-slate-100">
            {totalEntries}
          </p>
          <p className="text-[11px] font-mono text-slate-400 mt-1">Total entries stored</p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
          <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 text-[10px] font-bold uppercase tracking-wider mb-2">
            <MessageSquare className="w-3.5 h-3.5" />
            <span>AI Dialogue Turns</span>
          </div>
          <p className="text-3xl font-bold text-slate-900 dark:text-slate-100">
            {totalTurns}
          </p>
          <p className="text-[11px] font-mono text-slate-400 mt-1">Conversations with Gemini</p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
          <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 text-[10px] font-bold uppercase tracking-wider mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Dominant Mindset</span>
          </div>
          <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 capitalize">
            {totalEntries > 0 ? dominantMood : 'None yet'}
          </p>
          <p className="text-[11px] font-mono text-slate-400 mt-1">Most frequent state</p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
          <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold uppercase tracking-wider mb-2">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Avg. Depth</span>
          </div>
          <p className="text-3xl font-bold text-slate-900 dark:text-slate-100">
            {avgWords}
          </p>
          <p className="text-[11px] font-mono text-slate-400 mt-1">Words per reflection</p>
        </div>

      </div>

      {/* Main Insights Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Mood Breakdown (7 cols) */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Emotional Spectrum & Mindsets
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Distribution of emotional nuance recorded in your reflections.
              </p>
            </div>
            <BrainCircuit className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          </div>

          {moodDistribution.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">
              Write entries to start generating emotional distribution analytics.
            </p>
          ) : (
            <div className="space-y-4">
              {moodDistribution.map((item) => {
                const color = MOOD_COLORS[item.mood] || MOOD_COLORS.reflective;
                return (
                  <div 
                    key={item.mood}
                    className="cursor-pointer group"
                    onClick={() => onSelectMoodFilter(item.mood)}
                    title={`Click to filter journal by ${item.mood}`}
                  >
                    <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                      <span className="capitalize text-slate-800 dark:text-slate-200 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                        {item.mood} ({item.count})
                      </span>
                      <span className="font-mono text-slate-500 dark:text-slate-400">
                        {item.percentage}%
                      </span>
                    </div>

                    <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${color.bar} rounded-full transition-all duration-500`}
                        style={{ width: `${item.percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Top Thematic Tags & Philosophy (5 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          
          {/* Top Tags */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm flex-1">
            <div className="flex items-center gap-2 mb-4">
              <Tag className="w-4 h-4 text-slate-600 dark:text-slate-400" />
              <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Frequent Themes
              </h3>
            </div>

            {topTags.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">No tags recorded yet.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {topTags.map((t) => (
                  <span
                    key={t.tag}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 font-semibold"
                  >
                    <span>#{t.tag}</span>
                    <span className="px-1.5 py-0.2 rounded-md bg-slate-200 dark:bg-slate-800 text-[10px] font-mono text-slate-600 dark:text-slate-400">
                      {t.count}
                    </span>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Psychological Takeaway */}
          <div className="bg-indigo-50/70 dark:bg-indigo-950/40 rounded-2xl border border-indigo-200/80 dark:border-indigo-800/60 p-6 shadow-sm">
            <div className="flex items-center gap-2 mb-2 text-indigo-900 dark:text-indigo-200">
              <Sparkles className="w-4 h-4 text-indigo-600" />
              <h3 className="text-[10px] font-bold uppercase tracking-wider">
                Reflective Consistency
              </h3>
            </div>
            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-sans">
              "The unexamined life is not worth living, but the examined life begins with the courage to observe thoughts without judgment." Regular reflection strengthens metacognition and emotional resilience.
            </p>
          </div>

        </div>

      </div>

    </div>
  );
};
