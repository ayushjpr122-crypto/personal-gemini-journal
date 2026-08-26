import React, { useState, useMemo } from 'react';
import { 
  Search, 
  Filter, 
  Sparkles, 
  Calendar, 
  MessageSquare, 
  Tag, 
  ArrowUpDown, 
  PenLine, 
  BrainCircuit, 
  Compass, 
  Smile, 
  HeartHandshake, 
  Flame, 
  AlertCircle, 
  CloudRain,
  ChevronRight,
  BookOpen
} from 'lucide-react';
import type { JournalEntry, MoodType, FilterOptions } from '../types';

interface JournalHistoryListProps {
  entries: JournalEntry[];
  onSelectEntry: (entry: JournalEntry) => void;
  onNewEntry: () => void;
}

const MOOD_OPTIONS: Array<{ id: MoodType | 'all'; label: string }> = [
  { id: 'all', label: 'All Moods' },
  { id: 'reflective', label: 'Reflective' },
  { id: 'calm', label: 'Calm' },
  { id: 'grateful', label: 'Grateful' },
  { id: 'joyful', label: 'Joyful' },
  { id: 'motivated', label: 'Motivated' },
  { id: 'anxious', label: 'Anxious' },
  { id: 'melancholy', label: 'Melancholy' },
  { id: 'frustrated', label: 'Frustrated' },
];

const MOOD_ICONS: Record<MoodType, any> = {
  reflective: BrainCircuit,
  calm: Compass,
  grateful: HeartHandshake,
  joyful: Smile,
  motivated: Flame,
  anxious: AlertCircle,
  melancholy: CloudRain,
  frustrated: AlertCircle,
  neutral: Compass,
};

export const JournalHistoryList: React.FC<JournalHistoryListProps> = ({
  entries,
  onSelectEntry,
  onNewEntry,
}) => {
  const [filters, setFilters] = useState<FilterOptions>({
    searchQuery: '',
    selectedMood: 'all',
    selectedTag: 'all',
    sortBy: 'newest',
  });

  // Extract all unique tags
  const allUniqueTags = useMemo(() => {
    const set = new Set<string>();
    entries.forEach((e) => {
      e.tags?.forEach((t) => set.add(t.toLowerCase()));
    });
    return Array.from(set).sort();
  }, [entries]);

  // Filter & sort logic
  const filteredEntries = useMemo(() => {
    return entries.filter((entry) => {
      // Search query match
      if (filters.searchQuery.trim()) {
        const q = filters.searchQuery.toLowerCase();
        const matchesTitle = entry.title?.toLowerCase().includes(q);
        const matchesContent = entry.originalContent?.toLowerCase().includes(q);
        const matchesSummary = entry.aiSummary?.toLowerCase().includes(q);
        const matchesTags = entry.tags?.some((t) => t.toLowerCase().includes(q));
        if (!matchesTitle && !matchesContent && !matchesSummary && !matchesTags) {
          return false;
        }
      }

      // Mood match
      if (filters.selectedMood !== 'all' && entry.mood !== filters.selectedMood) {
        return false;
      }

      // Tag match
      if (filters.selectedTag !== 'all' && !entry.tags?.map(t => t.toLowerCase()).includes(filters.selectedTag)) {
        return false;
      }

      return true;
    }).sort((a, b) => {
      if (filters.sortBy === 'newest') return b.createdAt - a.createdAt;
      if (filters.sortBy === 'oldest') return a.createdAt - b.createdAt;
      if (filters.sortBy === 'most_turns') return (b.turnCount || 0) - (a.turnCount || 0);
      return 0;
    });
  }, [entries, filters]);

  const hasActiveFilters = filters.searchQuery || filters.selectedMood !== 'all' || filters.selectedTag !== 'all';

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      
      {/* Header with Title & Write CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            Journal History & Telemetry
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            {entries.length} reflections securely stored in your isolated user vault.
          </p>
        </div>

        <button
          type="button"
          id="new-entry-from-history-btn"
          onClick={onNewEntry}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs sm:text-sm shadow-md shadow-indigo-900/20 transition-all cursor-pointer"
        >
          <PenLine className="w-4 h-4" />
          <span>New Journal Entry</span>
        </button>
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 mb-6 shadow-sm flex flex-col md:flex-row gap-3">
        
        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            id="journal-search-input"
            value={filters.searchQuery}
            onChange={(e) => setFilters({ ...filters, searchQuery: e.target.value })}
            placeholder="Search entries by topic, thoughts, tags, or AI summaries..."
            className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
          />
        </div>

        {/* Mood Selector Dropdown */}
        <div className="flex items-center gap-2">
          <select
            id="filter-mood-select"
            value={filters.selectedMood}
            onChange={(e) => setFilters({ ...filters, selectedMood: e.target.value as any })}
            className="px-3 py-2 text-xs sm:text-sm rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
          >
            {MOOD_OPTIONS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>

          {/* Tags Dropdown if tags exist */}
          {allUniqueTags.length > 0 && (
            <select
              id="filter-tag-select"
              value={filters.selectedTag}
              onChange={(e) => setFilters({ ...filters, selectedTag: e.target.value })}
              className="px-3 py-2 text-xs sm:text-sm rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
            >
              <option value="all">All Tags</option>
              {allUniqueTags.map((t) => (
                <option key={t} value={t}>
                  #{t}
                </option>
              ))}
            </select>
          )}

          {/* Sort By Dropdown */}
          <select
            id="sort-by-select"
            value={filters.sortBy}
            onChange={(e) => setFilters({ ...filters, sortBy: e.target.value as any })}
            className="px-3 py-2 text-xs sm:text-sm rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="most_turns">Most Chat Turns</option>
          </select>
        </div>

      </div>

      {/* Active Filters Clear Trigger */}
      {hasActiveFilters && (
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-4 px-1">
          <span>Showing {filteredEntries.length} of {entries.length} entries</span>
          <button
            type="button"
            id="clear-filters-btn"
            onClick={() => setFilters({ searchQuery: '', selectedMood: 'all', selectedTag: 'all', sortBy: 'newest' })}
            className="text-indigo-600 dark:text-indigo-400 underline underline-offset-2 hover:opacity-80 cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      )}

      {/* Entries List */}
      {filteredEntries.length === 0 ? (
        <div className="text-center py-16 px-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <BookOpen className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-600 mb-3" />
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">
            {entries.length === 0 ? 'Your journal is waiting for its first thought' : 'No entries matched your filter'}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
            {entries.length === 0
              ? 'Start by writing a reflection about today. Gemini will provide empathetic perspectives, psychological nuance, and growth micro-actions.'
              : 'Try clearing the search query or adjusting the mood and tag filters.'}
          </p>
          {entries.length === 0 ? (
            <button
              type="button"
              id="empty-state-write-btn"
              onClick={onNewEntry}
              className="mt-5 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm cursor-pointer"
            >
              Write First Reflection
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setFilters({ searchQuery: '', selectedMood: 'all', selectedTag: 'all', sortBy: 'newest' })}
              className="mt-4 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 cursor-pointer"
            >
              Clear All Filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          {filteredEntries.map((entry) => {
            const MoodIcon = MOOD_ICONS[entry.mood] || BrainCircuit;
            const snippet = entry.originalContent.length > 160 
              ? `${entry.originalContent.slice(0, 160)}...` 
              : entry.originalContent;

            return (
              <div
                key={entry.id}
                id={`journal-card-${entry.id}`}
                onClick={() => onSelectEntry(entry)}
                className="group bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 flex flex-col justify-between hover:border-indigo-400/80 dark:hover:border-indigo-600/80 hover:shadow-md transition-all cursor-pointer text-left"
              >
                <div>
                  {/* Top Metadata */}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-indigo-50 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                      <MoodIcon className="w-3 h-3" />
                      <span>{entry.mood}</span>
                    </span>

                    <div className="flex items-center gap-2 text-[11px] font-mono text-slate-400">
                      <span>{new Date(entry.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
                      {entry.turnCount > 0 && (
                        <span className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 font-bold">
                          <MessageSquare className="w-3 h-3" />
                          <span>{entry.turnCount}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Title */}
                  <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors line-clamp-2">
                    {entry.title}
                  </h3>

                  {/* Snippet */}
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-2 line-clamp-3 leading-relaxed">
                    {snippet}
                  </p>
                </div>

                {/* Bottom Footer */}
                <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <div className="flex flex-wrap items-center gap-1.5 overflow-hidden max-h-6">
                    {entry.tags.slice(0, 3).map((t) => (
                      <span
                        key={t}
                        className="text-[10px] px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200/60 dark:border-slate-700/60"
                      >
                        #{t}
                      </span>
                    ))}
                  </div>

                  <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 group-hover:translate-x-0.5 transition-transform inline-flex items-center gap-1">
                    <span>Inspect</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                </div>

              </div>
            );
          })}
        </div>
      )}

    </div>
  );
};
