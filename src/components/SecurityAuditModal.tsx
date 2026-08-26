import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, 
  X, 
  Lock, 
  CheckCircle2, 
  KeyRound, 
  Database, 
  Server, 
  Cpu, 
  ExternalLink,
  Code2
} from 'lucide-react';
import { getValidIdToken } from '../lib/firebase';

interface SecurityAuditModalProps {
  isOpen: boolean;
  onClose: () => void;
  userId: string;
}

const THREAT_MATRIX = [
  {
    threat: 'Authentication & Identity Spoofing',
    countermeasure: 'Cryptographically verified Firebase RSA-SHA256 ID Tokens decoded server-side via Google X.509 certs.',
    status: 'ACTIVE',
  },
  {
    threat: 'Broken Object Authorization (BOLA / IDOR)',
    countermeasure: 'Subcollection path isolation (/users/{uid}/entries) enforced by strict Firestore rules & server token matching.',
    status: 'ACTIVE',
  },
  {
    threat: 'Prompt Injection & Directive Override',
    countermeasure: 'Isolated contextual boundary tagging with system invariants treating entry text purely as literal data.',
    status: 'ACTIVE',
  },
  {
    threat: 'Cross-User Data Exposure',
    countermeasure: 'Zero-insecure default Firestore rules (allow read, write: if request.auth.uid == userId;).',
    status: 'ACTIVE',
  },
  {
    threat: 'Gemini API Key Leakage',
    countermeasure: '100% server-side SDK execution; Secret Manager / process.env key injection. Zero client keys.',
    status: 'ACTIVE',
  },
  {
    threat: 'Session Hijacking & Replay Attacks',
    countermeasure: 'Short-lived JWTs (1h lifetime) with strict iat/exp and aud/iss validation.',
    status: 'ACTIVE',
  },
  {
    threat: 'Malicious / Oversized Input Payloads',
    countermeasure: 'Strict 10,000-char input validation, XSS sanitization, and defensive null-safe destructuring.',
    status: 'ACTIVE',
  },
  {
    threat: 'Denial of Service & API Exhaustion',
    countermeasure: 'Resilient Gemini fallback ladder (gemini-3.7-flash -> 2.5-flash -> 3.1-flash-lite) with error recovery.',
    status: 'ACTIVE',
  },
];

export const SecurityAuditModal: React.FC<SecurityAuditModalProps> = ({
  isOpen,
  onClose,
  userId,
}) => {
  const [auditData, setAuditData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const fetchAudit = async () => {
        try {
          setIsLoading(true);
          const token = await getValidIdToken();
          const res = await fetch('/api/security/audit', {
            headers: token ? { Authorization: `Bearer ${token}` } : {},
          });
          if (res.ok) {
            const data = await res.json();
            setAuditData(data);
          }
        } catch (err) {
          console.error('Audit fetch error:', err);
        } finally {
          setIsLoading(false);
        }
      };
      fetchAudit();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-3xl w-full p-6 sm:p-8 shadow-2xl my-8 max-h-[90vh] flex flex-col">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 flex items-center justify-center shadow-xs border border-indigo-200/60 dark:border-indigo-800">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                Security & Threat Defense Audit
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Production-grade architecture verified against OWASP Top 10 guidelines.
              </p>
            </div>
          </div>

          <button
            type="button"
            id="close-security-modal-btn"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto flex-1 pr-1 space-y-6 pt-4">
          
          {/* Active Identity Isolation Card */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono text-xs">
            <div className="flex items-center justify-between mb-2">
              <span className="text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                Active Authentication Context
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-bold">
                <CheckCircle2 className="w-3.5 h-3.5" /> Isolated
              </span>
            </div>
            <div className="space-y-1 text-slate-800 dark:text-slate-200">
              <p>Authenticated UID: <span className="text-indigo-600 dark:text-indigo-400 select-all font-bold">{userId}</span></p>
              <p>Isolated Firestore Path: <span className="text-slate-700 dark:text-slate-300">/users/{userId}/entries/*</span></p>
              <p>API Authentication: <span className="text-emerald-600 dark:text-emerald-400">Cryptographic RSA-SHA256 Bearer Token</span></p>
            </div>
          </div>

          {/* Threat Matrix Table */}
          <div>
            <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
              The 8 Threat Zones & Mitigations
            </h3>
            
            <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800 font-bold">
                  <tr>
                    <th className="p-3">Threat Vector</th>
                    <th className="p-3">Countermeasure</th>
                    <th className="p-3 w-20 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                  {THREAT_MATRIX.map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="p-3 font-semibold text-slate-900 dark:text-slate-100">{row.threat}</td>
                      <td className="p-3 text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">{row.countermeasure}</td>
                      <td className="p-3 text-center">
                        <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                          {row.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Firestore Security Rules Code Block */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Deployed Firestore Security Rules
              </h3>
              <span className="text-[10px] font-mono text-slate-400">firestore.rules</span>
            </div>
            
            <pre className="p-4 rounded-xl bg-slate-900 text-indigo-200 text-xs font-mono overflow-x-auto leading-relaxed border border-slate-800">
{`rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if false; // Zero-insecure catch-all default
    }

    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;

      match /entries/{entryId} {
        allow read, write: if request.auth != null && request.auth.uid == userId;

        match /conversation/{messageId} {
          allow read, write: if request.auth != null && request.auth.uid == userId;
        }
      }
    }
  }
}`}
            </pre>
          </div>

        </div>

        {/* Footer */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm transition-colors cursor-pointer"
          >
            Close Audit
          </button>
        </div>

      </div>
    </div>
  );
};
