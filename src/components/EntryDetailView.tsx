import React, { useState, useEffect, useRef } from 'react';
import { 
  ArrowLeft, 
  Sparkles, 
  Send, 
  MessageSquare, 
  CheckSquare, 
  Square, 
  Download, 
  Trash2, 
  BrainCircuit, 
  Compass, 
  Smile, 
  HeartHandshake, 
  Flame, 
  AlertCircle, 
  CloudRain, 
  Tag, 
  Calendar, 
  Clock, 
  FileText,
  RotateCw,
  Copy,
  Check
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import type { JournalEntry, ChatMessage, MoodType } from '../types';
import { subscribeToConversation } from '../lib/firebase';

interface EntryDetailViewProps {
  userId: string;
  entry: JournalEntry;
  onBack: () => void;
  onSendMessage: (entryId: string, message: string, history: ChatMessage[], entryContext: string) => Promise<void>;
  onSummarizeDialogue: (entryId: string, originalContent: string, conversation: ChatMessage[]) => Promise<void>;
  onDeleteEntry: (entryId: string) => Promise<void>;
  isSendingChat: boolean;
  isSummarizing: boolean;
}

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

const SUGGESTED_QUESTIONS = [
  'What hidden assumption might I be making in this reflection?',
  'How can I reframe this situation with self-compassion?',
  'What is one practical micro-habit to address this today?',
  'What is the deeper emotional need underneath this thought?',
];

export const EntryDetailView: React.FC<EntryDetailViewProps> = ({
  userId,
  entry,
  onBack,
  onSendMessage,
  onSummarizeDialogue,
  onDeleteEntry,
  isSendingChat,
  isSummarizing,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [completedActionItems, setCompletedActionItems] = useState<Record<number, boolean>>({});
  const [copiedContent, setCopiedContent] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const chatScrollRef = useRef<HTMLDivElement>(null);

  // Subscribe to real-time conversation subcollection
  useEffect(() => {
    const unsubscribe = subscribeToConversation(
      userId,
      entry.id,
      (fetchedMessages) => {
        setMessages(fetchedMessages);
      },
      (err) => {
        console.error('Error fetching conversation:', err);
      }
    );
    return () => unsubscribe();
  }, [userId, entry.id]);

  // Auto-scroll chat to bottom
  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [messages, isSendingChat]);

  const handleSend = async () => {
    if (!inputMessage.trim() || isSendingChat) return;
    const text = inputMessage.trim();
    setInputMessage('');
    try {
      await onSendMessage(entry.id, text, messages, entry.originalContent);
    } catch (err) {
      console.error('Failed to send message:', err);
      setInputMessage(text); // restore on failure
    }
  };

  const handleToggleActionItem = (idx: number) => {
    setCompletedActionItems((prev) => ({
      ...prev,
      [idx]: !prev[idx],
    }));
  };

  const handleCopyOriginal = async () => {
    try {
      await navigator.clipboard.writeText(entry.originalContent);
      setCopiedContent(true);
      setTimeout(() => setCopiedContent(false), 2000);
    } catch {
      // Fallback
    }
  };

  const handleExportMarkdown = () => {
    const transcript = messages.map(m => `**${m.role === 'user' ? 'You' : 'Gemini'}**: ${m.content}`).join('\n\n');
    const md = `# ${entry.title}
*Date: ${new Date(entry.createdAt).toLocaleDateString()} | Mood: ${entry.mood} | Tags: ${entry.tags.join(', ')}*

## Original Thought
${entry.originalContent}

## Gemini Synthesis
${entry.aiSummary}

## AI Reflection
${entry.aiReflection}

## Actionable Takeaways
${entry.aiActionItems.map(item => `- [ ] ${item}`).join('\n')}

---
## Multi-Turn Dialogue
${transcript || '(No additional conversation turns)'}
`;

    const blob = new Blob([md], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${entry.title.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase()}_journal.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const MoodIcon = MOOD_ICONS[entry.mood] || BrainCircuit;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      
      {/* Top Bar Navigation & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        
        <button
          type="button"
          id="back-to-journal-btn"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs sm:text-sm font-semibold transition-colors cursor-pointer shadow-2xs"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Journal</span>
        </button>

        <div className="flex items-center gap-2">
          
          <button
            type="button"
            id="export-md-btn"
            onClick={handleExportMarkdown}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold transition-colors cursor-pointer"
            title="Export as Markdown file"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Export .md</span>
          </button>

          <button
            type="button"
            id="delete-entry-btn"
            onClick={() => setShowDeleteConfirm(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 text-xs font-semibold transition-colors cursor-pointer"
            title="Delete this journal entry"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Delete</span>
          </button>

        </div>

      </div>

      {/* Entry Header Card */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 mb-6 shadow-sm">
        
        {/* Metadata Row */}
        <div className="flex flex-wrap items-center gap-3 mb-4 text-xs text-slate-500 dark:text-slate-400">
          
          {/* Mood Badge */}
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-indigo-50 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 font-bold border border-indigo-200 dark:border-indigo-800 uppercase text-[10px] tracking-wider">
            <MoodIcon className="w-3.5 h-3.5" />
            <span>{entry.mood}</span>
          </span>

          <div className="flex items-center gap-1 font-mono text-[11px]">
            <Calendar className="w-3.5 h-3.5 opacity-70" />
            <span>{new Date(entry.createdAt).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</span>
          </div>

          <div className="flex items-center gap-1 font-mono text-[11px]">
            <Clock className="w-3.5 h-3.5 opacity-70" />
            <span>{new Date(entry.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
          </div>

          {messages.length > 0 && (
            <span className="ml-auto inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px] font-mono border border-slate-200 dark:border-slate-700">
              <MessageSquare className="w-3 h-3" />
              <span>{messages.length} dialogue turns</span>
            </span>
          )}

        </div>

        {/* Title */}
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 tracking-tight leading-tight">
          {entry.title}
        </h1>

        {/* Tags */}
        {entry.tags.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 mt-4">
            {entry.tags.map((t) => (
              <span
                key={t}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium border border-slate-200 dark:border-slate-700"
              >
                <Tag className="w-3 h-3 opacity-60" />
                <span>{t}</span>
              </span>
            ))}
          </div>
        )}

      </div>

      {/* Main Grid: Original Content & Gemini Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8">
        
        {/* Left Column: Original Thought (5 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between flex-1 shadow-sm">
            <div>
              <div className="flex items-center justify-between mb-3 border-b border-slate-100 dark:border-slate-800 pb-2.5">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-slate-600 dark:text-slate-400" />
                  <h2 className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 dark:text-slate-400">
                    Original Thought
                  </h2>
                </div>
                
                <button
                  type="button"
                  id="copy-original-btn"
                  onClick={handleCopyOriginal}
                  className="p-1 rounded-md text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  title="Copy original entry"
                >
                  {copiedContent ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>

              <div className="text-slate-800 dark:text-slate-200 text-sm leading-relaxed whitespace-pre-wrap">
                {entry.originalContent}
              </div>
            </div>

            <div className="mt-6 pt-3 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-400 dark:text-slate-500 flex items-center justify-between font-mono">
              <span>{entry.originalContent.split(/\s+/).filter(Boolean).length} words</span>
              <span>Encrypted at rest • UID Bound</span>
            </div>
          </div>

          {/* Action Items Box */}
          {entry.aiActionItems && entry.aiActionItems.length > 0 && (
            <div className="bg-emerald-50/60 dark:bg-emerald-950/30 rounded-2xl border border-emerald-200/80 dark:border-emerald-800/60 p-6 shadow-sm">
              <div className="flex items-center gap-2 mb-3">
                <CheckSquare className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-800 dark:text-emerald-300">
                  Micro-Habits & Action Takeaways
                </h3>
              </div>

              <ul className="space-y-2.5">
                {entry.aiActionItems.map((item, idx) => {
                  const isDone = !!completedActionItems[idx];
                  return (
                    <li
                      key={idx}
                      onClick={() => handleToggleActionItem(idx)}
                      className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-800 dark:text-slate-200 cursor-pointer group"
                    >
                      <button
                        type="button"
                        className="mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400 focus:outline-none"
                      >
                        {isDone ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4 opacity-70 group-hover:opacity-100" />}
                      </button>
                      <span className={isDone ? 'line-through opacity-60' : 'leading-relaxed'}>
                        {item}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

        </div>

        {/* Right Column: AI Synthesis & Deep Psychological Reflection (7 cols) */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm">
            
            {/* Synthesis Header */}
            <div className="flex items-center justify-between mb-4 border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <h2 className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-900 dark:text-slate-100">
                  Gemini Psychological Reflection
                </h2>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200/60 dark:border-indigo-800 font-bold uppercase">
                Server-Side Verified
              </span>
            </div>

            {/* AI Summary Block */}
            {entry.aiSummary && (
              <div className="mb-6 p-4 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/60 text-slate-800 dark:text-slate-200 text-sm leading-relaxed italic font-medium">
                "{entry.aiSummary}"
              </div>
            )}

            {/* AI Deep Reflection Markdown Body */}
            <div className="prose prose-slate dark:prose-invert max-w-none text-sm sm:text-base leading-relaxed text-slate-800 dark:text-slate-200">
              <div className="space-y-4">
                <ReactMarkdown>{entry.aiReflection || 'No reflection generated for this entry.'}</ReactMarkdown>
              </div>
            </div>

          </div>

        </div>

      </div>

      {/* Multi-Turn Companion Dialogue Section */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm">
        
        {/* Section Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6 border-b border-slate-100 dark:border-slate-800 pb-4">
          
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold shadow-sm shadow-indigo-900/30">
              <MessageSquare className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Explore Deeper with Gemini
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Multi-turn Socratic dialogue grounded in your journal reflection.
              </p>
            </div>
          </div>

          {/* Auto-Summarize Dialogue CTA */}
          {messages.length >= 2 && (
            <button
              type="button"
              id="summarize-dialogue-btn"
              onClick={() => onSummarizeDialogue(entry.id, entry.originalContent, messages)}
              disabled={isSummarizing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/80 text-xs font-bold border border-indigo-200 dark:border-indigo-800 transition-colors disabled:opacity-50 cursor-pointer"
            >
              {isSummarizing ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  <span>Synthesizing Breakthroughs...</span>
                </>
              ) : (
                <>
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>Auto-Summarize Dialogue</span>
                </>
              )}
            </button>
          )}

        </div>

        {/* Chat Message List Container */}
        <div 
          ref={chatScrollRef}
          className="max-h-96 overflow-y-auto space-y-4 mb-6 pr-2 scroll-smooth"
        >
          {messages.length === 0 ? (
            <div className="text-center py-8 text-slate-400 dark:text-slate-500">
              <p className="text-sm font-medium">No conversation turns yet.</p>
              <p className="text-xs mt-1">
                Ask a follow-up question below or pick a prompt to explore this reflection deeper.
              </p>
            </div>
          ) : (
            messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex items-start gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  {!isUser && (
                    <div className="w-8 h-8 rounded-lg bg-indigo-500 text-white flex items-center justify-center shrink-0 font-bold text-xs shadow-sm">
                      G
                    </div>
                  )}

                  <div
                    className={`max-w-xl p-4 rounded-2xl text-xs sm:text-sm leading-relaxed ${
                      isUser
                        ? 'bg-indigo-600 text-white rounded-tr-none shadow-md shadow-indigo-200 dark:shadow-none'
                        : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-800 rounded-tl-none'
                    }`}
                  >
                    {!isUser ? (
                      <div>
                        <ReactMarkdown>{msg.content}</ReactMarkdown>
                        {msg.modelUsed && (
                          <div className="mt-2 pt-2 border-t border-slate-200 dark:border-slate-800 text-[10px] text-slate-400 font-mono">
                            Model: {msg.modelUsed}
                          </div>
                        )}
                      </div>
                    ) : (
                      <p className="whitespace-pre-wrap">{msg.content}</p>
                    )}
                  </div>

                  {isUser && (
                    <div className="w-8 h-8 rounded-lg bg-slate-800 text-slate-200 font-semibold text-xs flex items-center justify-center shrink-0 shadow-sm">
                      You
                    </div>
                  )}
                </div>
              );
            })
          )}

          {isSendingChat && (
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-indigo-500 text-white flex items-center justify-center shrink-0 font-bold text-xs">
                G
              </div>
              <div className="bg-slate-50 dark:bg-slate-950 p-3 rounded-2xl rounded-tl-none border border-slate-200 dark:border-slate-800 text-xs text-slate-500 flex items-center gap-2">
                <div className="w-3 h-3 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
                <span>Gemini is reflecting...</span>
              </div>
            </div>
          )}
        </div>

        {/* Suggested Quick Inquiry Pills */}
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-400 font-medium">Inquiry starters:</span>
          {SUGGESTED_QUESTIONS.map((q, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setInputMessage(q)}
              className="text-xs px-3 py-1 rounded-lg bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 transition-colors text-left cursor-pointer"
            >
              {q}
            </button>
          ))}
        </div>

        {/* Chat Input Bar */}
        <div className="flex items-center gap-2">
          <input
            type="text"
            id="companion-chat-input"
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="Ask Gemini a question about this thought, explore feelings, or seek reframing..."
            disabled={isSendingChat}
            className="flex-1 px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
          />

          <button
            type="button"
            id="send-chat-btn"
            onClick={handleSend}
            disabled={!inputMessage.trim() || isSendingChat}
            className="px-5 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </div>

      </section>

      {/* Delete Confirmation Dialog */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-sm w-full p-6 shadow-xl">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Delete Journal Entry?
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
              This will permanently delete this journal entry and its attached multi-turn conversation from your private Firestore database.
            </p>
            <div className="flex items-center justify-end gap-3 mt-6">
              <button
                type="button"
                id="cancel-delete-btn"
                onClick={() => setShowDeleteConfirm(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                id="confirm-delete-btn"
                onClick={async () => {
                  await onDeleteEntry(entry.id);
                  setShowDeleteConfirm(false);
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-xs cursor-pointer"
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
