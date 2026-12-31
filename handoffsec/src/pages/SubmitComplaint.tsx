import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Sparkles,
  Send,
  ShieldCheck,
  Search,
  Upload,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  BookOpen,
  FileText,
  X,
  PhoneCall,
  Wand2,
  Undo2,
  Mail,
  Lock,
} from 'lucide-react';
import { apiRequest } from '../services/api';
import type { SolutionArticle, VirusTotalReport } from '../types';
import { VirusTotalCard } from '../components/VirusTotalCard';

interface ChatMsg {
  role: 'user' | 'assistant';
  content: string;
  followUpQuestions?: string[];
}

const PLATFORMS = [
  'Instagram',
  'Facebook',
  'Telegram',
  'WhatsApp',
  'Google',
  'Phone / Call / SMS',
  'Banking / UPI',
  'ShareChat',
  'LinkedIn',
  'Snapchat',
  'Reddit',
  'Discord',
  'Pinterest',
  'X (Twitter)',
  'Quora',
  'Josh',
  'Others',
];

const CATEGORIES = [
  'Account disabled',
  'Account hacked',
  'Financial scam',
  'Fraud calls',
  'Sexual harassment',
  'Phishing links',
  'Identity theft',
  'Unauthorized account access',
  'Malware & device compromise',
  'Data breach / privacy violation',
  '__CUSTOM__',
];

const EXAMPLE_PROMPTS = [
  'My Instagram account suddenly got disabled without any reason.',
  'I lost ₹30,000 in a Telegram prepaid task scam via https://task-bonus-pay.xyz/claim',
  'I got a fraud call pretending to be customs police asking for money (digital arrest).',
  'Someone is sending harassing abusive messages and blackmailing me on Instagram.',
];

export function SubmitComplaint() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      role: 'assistant',
      content:
        'Hello! Tell me about any digital safety or cybercrime issue — account bans, fraud calls, money scams, online sexual harassment, phishing links, or malware. I will suggest quick help first and prepare a structured complaint for you.',
    },
  ]);
  const [input, setInput] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMode, setAiMode] = useState('');

  // Form fields
  const [platform, setPlatform] = useState(searchParams.get('platform') || 'Instagram');
  const [categorySelect, setCategorySelect] = useState(searchParams.get('category') || 'Account disabled');
  const [customCategory, setCustomCategory] = useState('');
  const [priority, setPriority] = useState<'Low' | 'Medium' | 'High' | 'Critical'>('Medium');
  const [stateName, setStateName] = useState('Kerala');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [originalDescription, setOriginalDescription] = useState<string | null>(null);
  const [refiningDesc, setRefiningDesc] = useState(false);
  const [aiSummary, setAiSummary] = useState('');
  const [aiCluster, setAiCluster] = useState('');
  const [escalationReason, setEscalationReason] = useState('');
  const [escalationNeeded, setEscalationNeeded] = useState(true);
  const [isPublicCase, setIsPublicCase] = useState(true);

  // Financial Fraud / 1930 Helpline CTA Form
  const [amountLost, setAmountLost] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [transactionId, setTransactionId] = useState('');
  const [bankOrApp, setBankOrApp] = useState('');
  const [incidentDate, setIncidentDate] = useState('');
  const [called1930, setCalled1930] = useState(false);
  const [ncrpFiled, setNcrpFiled] = useState(false);
  const [ncrpAckNumber, setNcrpAckNumber] = useState('');
  const [contactPhone, setContactPhone] = useState('');

  // Auto-mail route preview from imported Excel directory
  const [routedContact, setRoutedContact] = useState<{ name: string; email: string; officialSource?: string } | null>(null);

  // Self-help & VirusTotal
  const [recommendedSolutions, setRecommendedSolutions] = useState<SolutionArticle[]>([]);
  const [selfHelpTried, setSelfHelpTried] = useState(false);
  const [submittedUrl, setSubmittedUrl] = useState('');
  const [vtReport, setVtReport] = useState<VirusTotalReport | null>(null);
  const [vtLoading, setVtLoading] = useState(false);

  // Evidence upload & consent
  const [files, setFiles] = useState<File[]>([]);
  const [authorizationConfirmed, setAuthorizationConfirmed] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const effectiveCategory = categorySelect === '__CUSTOM__' ? customCategory.trim() || 'Custom issue' : categorySelect;
  const isMoneyFraud = /financial|scam|money|upi|fraud/i.test(effectiveCategory) && !/fraud calls/i.test(effectiveCategory);
  const isSensitive = /sexual|harass|extort|breach|privacy/i.test(effectiveCategory);

  useEffect(() => {
    const prefill = searchParams.get('issue');
    if (prefill) sendToAI(prefill);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Fetch auto-mail routing target from Excel SupportDirectory whenever category/state/platform changes
  useEffect(() => {
    const q = new URLSearchParams({ category: effectiveCategory, state: stateName, platform });
    apiRequest<{ target: { name: string; email: string; officialSource?: string } | null }>(
      `/api/directory/route-preview?${q.toString()}`
    )
      .then((res) => setRoutedContact(res.target || null))
      .catch(() => {});
  }, [effectiveCategory, stateName, platform]);

  const sendToAI = async (customText?: string) => {
    const text = (customText ?? input).trim();
    if (!text || aiLoading) return;
    setError('');
    setInput('');

    const nextMessages: ChatMsg[] = [...messages, { role: 'user', content: text }];
    setMessages(nextMessages);
    setAiLoading(true);

    try {
      const data = await apiRequest('/api/ai/refine', {
        method: 'POST',
        body: JSON.stringify({
          message: text,
          conversation: nextMessages.map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      setAiMode(data.mode || 'smart-engine');
      setMessages([
        ...nextMessages,
        {
          role: 'assistant',
          content: data.assistantReply,
          followUpQuestions: data.followUpQuestions,
        },
      ]);

      if (data.structured) {
        setPlatform(data.structured.platform);
        const cat = data.structured.category;
        if (CATEGORIES.includes(cat)) {
          setCategorySelect(cat);
        } else {
          setCategorySelect('__CUSTOM__');
          setCustomCategory(cat);
        }
        setPriority(data.structured.priority);
        setTitle(data.structured.title);
        setDescription(data.structured.description);
        setAiSummary(data.structured.aiSummary);
        setAiCluster(data.structured.aiCluster || '');
        setEscalationReason(data.structured.escalationReason);
        setEscalationNeeded(Boolean(data.structured.escalationNeeded));
        if (data.structured.isSensitive) setIsPublicCase(false);
      }

      if (data.routedContact) setRoutedContact(data.routedContact);
      if (Array.isArray(data.recommendedSolutions)) setRecommendedSolutions(data.recommendedSolutions);
      if (data.extractedUrl) {
        setSubmittedUrl(data.extractedUrl);
        runVirusTotalScan(data.extractedUrl);
      }
    } catch (err: any) {
      setError(err.message || 'Could not reach the AI assistant.');
    } finally {
      setAiLoading(false);
    }
  };

  // Dedicated Refine Button beside Description box
  const handleRefineDescription = async () => {
    if (!description.trim() || description.trim().length < 5) {
      setError('Write a brief description first, then click Refine.');
      return;
    }
    setError('');
    setRefiningDesc(true);
    try {
      setOriginalDescription(description);
      const data = await apiRequest('/api/ai/refine-description', {
        method: 'POST',
        body: JSON.stringify({
          description,
          platform,
          category: effectiveCategory,
          title,
        }),
      });
      setDescription(data.refinedDescription);
      if (!title.trim() && data.suggestedTitle) setTitle(data.suggestedTitle);
      if (data.aiSummary) setAiSummary(data.aiSummary);
      if (data.aiCluster) setAiCluster(data.aiCluster);
      if (data.suggestedPriority) setPriority(data.suggestedPriority);
      if (data.isSensitive) setIsPublicCase(false);
      if (data.extractedUrl && !submittedUrl) setSubmittedUrl(data.extractedUrl);
      setAiMode(data.mode || 'smart-engine');
    } catch (err: any) {
      setError(err.message || 'Could not refine description.');
    } finally {
      setRefiningDesc(false);
    }
  };

  const runVirusTotalScan = async (overrideUrl?: string) => {
    const target = (overrideUrl ?? submittedUrl).trim();
    if (!target) return;
    setVtLoading(true);
    setError('');
    try {
      const data = await apiRequest<{ report: VirusTotalReport }>('/api/virustotal/scan', {
        method: 'POST',
        body: JSON.stringify({ target }),
      });
      setVtReport(data.report);
      if (data.report.malicious >= 1 && (priority === 'Low' || priority === 'Medium')) {
        setPriority('High');
      }
    } catch (err: any) {
      setError(err.message || 'Threat scan failed.');
    } finally {
      setVtLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const picked = Array.from(e.target.files).slice(0, 5);
    setFiles((prev) => [...prev, ...picked].slice(0, 5));
  };

  const handleSubmitComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (categorySelect === '__CUSTOM__' && !customCategory.trim()) {
      setError('Please enter your custom category name.');
      return;
    }
    if (!title.trim() || !description.trim()) {
      setError('Please fill in a complaint title and description.');
      return;
    }
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('platform', platform);
      formData.append('category', effectiveCategory);
      formData.append('isCustomCategory', String(categorySelect === '__CUSTOM__'));
      formData.append('priority', priority);
      formData.append('state', stateName);
      formData.append('title', title.trim());
      formData.append('description', description.trim());
      formData.append('aiSummary', aiSummary.trim());
      formData.append('submittedUrl', submittedUrl.trim());
      formData.append('authorizationConfirmed', String(authorizationConfirmed));
      formData.append('selfHelpTried', String(selfHelpTried));
      formData.append('isPublicCase', String(isSensitive ? false : isPublicCase));
      formData.append('aiRecommendedEscalation', String(escalationNeeded));
      if (vtReport) formData.append('virusTotalReport', JSON.stringify(vtReport));

      if (isMoneyFraud || Number(amountLost) > 0) {
        formData.append(
          'financialFraudDetails',
          JSON.stringify({
            isFinancialFraud: true,
            amountLost: Number(amountLost || 0),
            currency: 'INR',
            paymentMethod,
            transactionId,
            bankOrApp,
            incidentDate,
            state: stateName,
            called1930,
            ncrpFiled,
            ncrpAckNumber,
            contactPhone,
          })
        );
      }

      files.forEach((f) => formData.append('evidence', f));

      const data = await apiRequest<{ complaint: { complaintId: string } }>('/api/complaints', {
        method: 'POST',
        body: formData,
      });

      navigate(`/complaints/${data.complaint.complaintId}?created=1`);
    } catch (err: any) {
      setError(err.message || 'Could not submit complaint.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-[#172B4D]">Report a Security Problem</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Covers account disables, hacks, fraud calls, financial scams, sexual harassment, phishing, malware, and custom issues.
          </p>
        </div>
        {aiMode && (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1 rounded-full bg-blue-50 text-[#155EEF] border border-blue-100 self-start">
            <Sparkles className="w-3.5 h-3.5" />
            {aiMode.startsWith('llm') ? `Live AI (${aiMode})` : 'Smart Complaint Engine'}
          </span>
        )}
      </div>

      {error && (
        <div className="px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700 font-medium">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: AI Assistant + Self-Help */}
        <div className="lg:col-span-5 space-y-5">
          <div className="hs-card flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 bg-[#172B4D] text-white flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-[#155EEF] flex items-center justify-center">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <div className="text-sm font-semibold leading-tight">AI Complaint Assistant</div>
                <div className="text-[11px] text-blue-200 leading-tight">Explain in plain English — any cyber issue</div>
              </div>
            </div>

            <div className="p-4 space-y-3 max-h-[380px] overflow-y-auto bg-[#F4F8FF]/50">
              {messages.map((m, i) => (
                <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[90%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      m.role === 'user'
                        ? 'bg-[#155EEF] text-white rounded-br-sm'
                        : 'bg-white text-[#172B4D] border border-slate-200 rounded-bl-sm'
                    }`}
                  >
                    <div className="whitespace-pre-wrap">{m.content.replace(/\*\*/g, '')}</div>
                    {m.followUpQuestions && m.followUpQuestions.length > 0 && (
                      <div className="mt-2.5 pt-2 border-t border-slate-100 space-y-1.5">
                        <div className="text-[11px] font-semibold text-[#155EEF] uppercase tracking-wider">
                          Quick questions
                        </div>
                        {m.followUpQuestions.map((q, qi) => (
                          <button
                            key={qi}
                            type="button"
                            onClick={() => setInput(q.replace(/\?$/, ': '))}
                            className="block w-full text-left text-xs px-2.5 py-1.5 rounded-lg bg-[#F4F8FF] hover:bg-blue-100 text-[#172B4D]"
                          >
                            {q}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {aiLoading && (
                <div className="px-4 py-2 rounded-2xl bg-white border border-slate-200 text-xs text-slate-500 w-fit">
                  Analyzing issue & matching support directory…
                </div>
              )}
            </div>

            <div className="px-4 py-2.5 bg-white border-t border-slate-100">
              <div className="text-[11px] font-medium text-slate-500 mb-1.5">Try an example:</div>
              <div className="flex flex-wrap gap-1.5">
                {EXAMPLE_PROMPTS.map((p, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => sendToAI(p)}
                    className="text-[11px] px-2.5 py-1 rounded-full bg-slate-100 hover:bg-blue-50 hover:text-[#155EEF] text-slate-600 truncate max-w-[240px]"
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendToAI();
              }}
              className="p-3 bg-white border-t border-slate-200 flex gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Describe what happened…"
                className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#155EEF]/20 focus:border-[#155EEF]"
              />
              <button
                type="submit"
                disabled={aiLoading || !input.trim()}
                className="px-4 py-2.5 rounded-xl bg-[#155EEF] hover:bg-[#0E4BD1] text-white text-sm font-medium inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>

          {/* Self-Help First Panel */}
          {recommendedSolutions.length > 0 && (
            <div className="hs-card p-5 border-emerald-200 bg-emerald-50/40 space-y-3">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-emerald-700" />
                <h3 className="text-sm font-semibold text-[#172B4D]">Self-Help First: Try These Steps</h3>
              </div>
              {recommendedSolutions.slice(0, 2).map((sol) => (
                <div key={sol.slug} className="p-3.5 rounded-xl bg-white border border-emerald-100">
                  <div className="font-semibold text-xs text-[#172B4D]">{sol.title}</div>
                  <ol className="mt-2 space-y-1 text-xs text-slate-600 list-decimal list-inside">
                    {sol.steps.slice(0, 3).map((st, idx) => (
                      <li key={idx}>
                        <span className="font-medium text-[#172B4D]">{st.title}:</span> {st.detail}
                      </li>
                    ))}
                  </ol>
                  {sol.officialLinks?.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {sol.officialLinks.map((lnk) => (
                        <a
                          key={lnk.url}
                          href={lnk.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#155EEF] hover:underline"
                        >
                          {lnk.label} <ExternalLink className="w-3 h-3" />
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              <label className="flex items-center gap-2 text-xs text-[#172B4D] font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={selfHelpTried}
                  onChange={(e) => setSelfHelpTried(e.target.checked)}
                  className="rounded border-slate-300 text-[#155EEF]"
                />
                I tried these steps (or urgent harm occurred) and want to file formally.
              </label>
            </div>
          )}
        </div>

        {/* Right: Structured Complaint Form + Refine Button + Custom Category + 1930 CTA */}
        <form onSubmit={handleSubmitComplaint} className="lg:col-span-7 space-y-5">
          {/* National Cyber Helpline 1930 CTA Form for Money Fraud */}
          {isMoneyFraud && (
            <div className="rounded-xl border-2 border-red-300 bg-red-50 overflow-hidden shadow-sm">
              <div className="px-5 py-3.5 bg-red-600 text-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <PhoneCall className="w-5 h-5 shrink-0" />
                  <div>
                    <div className="text-sm font-bold">National Cyber Helpline — Call 1930 Immediately!</div>
                    <div className="text-[11px] text-red-100">
                      For active financial fraud in India, report within the golden hour at cybercrime.gov.in.
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href="tel:1930"
                    className="px-3.5 py-1.5 rounded-lg bg-white text-red-700 text-xs font-bold hover:bg-red-50"
                  >
                    Dial 1930
                  </a>
                  <a
                    href="https://cybercrime.gov.in"
                    target="_blank"
                    rel="noreferrer"
                    className="px-3.5 py-1.5 rounded-lg bg-red-800 hover:bg-red-900 text-white text-xs font-semibold inline-flex items-center gap-1"
                  >
                    cybercrime.gov.in <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
              <div className="p-4 space-y-3">
                <div className="text-xs font-semibold text-red-900">
                  Financial Fraud Quick Details (attached to your complaint & auto-mail notice)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-medium text-red-900 mb-1">Amount Lost (₹)</label>
                    <input
                      type="number"
                      min="0"
                      value={amountLost}
                      onChange={(e) => setAmountLost(e.target.value)}
                      placeholder="e.g., 25000"
                      className="w-full px-3 py-1.5 rounded-lg border border-red-200 bg-white text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-red-900 mb-1">Payment Method</label>
                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg border border-red-200 bg-white text-xs"
                    >
                      {['UPI', 'Net Banking / IMPS / NEFT', 'Credit / Debit Card', 'Wallet', 'Crypto', 'Other'].map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-red-900 mb-1">Bank / Payment App</label>
                    <input
                      type="text"
                      value={bankOrApp}
                      onChange={(e) => setBankOrApp(e.target.value)}
                      placeholder="SBI, GPay, PhonePe…"
                      className="w-full px-3 py-1.5 rounded-lg border border-red-200 bg-white text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-red-900 mb-1">UTR / Transaction ID</label>
                    <input
                      type="text"
                      value={transactionId}
                      onChange={(e) => setTransactionId(e.target.value)}
                      placeholder="12-digit reference"
                      className="w-full px-3 py-1.5 rounded-lg border border-red-200 bg-white text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-red-900 mb-1">Transaction Date</label>
                    <input
                      type="date"
                      value={incidentDate}
                      onChange={(e) => setIncidentDate(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg border border-red-200 bg-white text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-red-900 mb-1">Callback Phone</label>
                    <input
                      type="tel"
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      placeholder="+91 …"
                      className="w-full px-3 py-1.5 rounded-lg border border-red-200 bg-white text-xs"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-4 text-xs text-red-900 pt-1">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer font-medium">
                    <input type="checkbox" checked={called1930} onChange={(e) => setCalled1930(e.target.checked)} />
                    I have called 1930 helpline
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer font-medium">
                    <input type="checkbox" checked={ncrpFiled} onChange={(e) => setNcrpFiled(e.target.checked)} />
                    I filed on cybercrime.gov.in
                  </label>
                  {ncrpFiled && (
                    <input
                      type="text"
                      value={ncrpAckNumber}
                      onChange={(e) => setNcrpAckNumber(e.target.value)}
                      placeholder="NCRP Ack No."
                      className="px-2.5 py-1 rounded-lg border border-red-200 bg-white text-xs font-mono"
                    />
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="hs-card p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-semibold text-[#172B4D] flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#155EEF]" />
                  Structured Complaint Form
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Pick a category or define your own, then click <strong>Refine</strong> on the description.
                </p>
              </div>
              {aiCluster && (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-1 rounded-full bg-[#F4F8FF] text-[#155EEF] border border-blue-100">
                  <Sparkles className="w-3 h-3" /> AI Group: {aiCluster}
                </span>
              )}
            </div>

            {isSensitive && (
              <div className="p-3 rounded-xl bg-purple-50 border border-purple-200 text-xs text-purple-900 flex items-start gap-2">
                <Lock className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Confidential Handling Enabled:</strong> Sexual harassment / privacy reports are automatically kept private, prioritized as <strong>Critical</strong>, and never shown in community threads.
                </span>
              </div>
            )}

            {escalationReason && (
              <div className="p-3 rounded-lg bg-[#F4F8FF] border border-blue-100 text-xs text-[#172B4D] flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-[#155EEF] shrink-0 mt-0.5" />
                <span>{escalationReason}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#172B4D] mb-1">Platform / Channel</label>
                <select
                  value={platform}
                  onChange={(e) => setPlatform(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white"
                >
                  {PLATFORMS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#172B4D] mb-1">Category</label>
                <select
                  value={categorySelect}
                  onChange={(e) => setCategorySelect(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c === '__CUSTOM__' ? '+ Custom category (specify)' : c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#172B4D] mb-1">Priority</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white"
                >
                  {['Low', 'Medium', 'High', 'Critical'].map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#172B4D] mb-1">State / Jurisdiction</label>
                <select
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white"
                >
                  {['Kerala', 'Andhra Pradesh', 'All India / Other State'].map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* User-defined custom category field */}
            {categorySelect === '__CUSTOM__' && (
              <div className="p-3 rounded-xl bg-purple-50/70 border border-purple-200">
                <label className="block text-xs font-semibold text-purple-900 mb-1">
                  Enter Your Custom Category (AI will automatically sort related issues together)
                </label>
                <input
                  type="text"
                  required
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value)}
                  placeholder="e.g., Creator account shadowban & disabled, SIM swap fraud, College group harassment…"
                  className="w-full px-3.5 py-2 rounded-lg border border-purple-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-300"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#172B4D] mb-1">Complaint Title</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Fraud call claiming parcel seizure, or Instagram disabled unexpectedly"
                className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#155EEF]/20 focus:border-[#155EEF]"
              />
            </div>

            {/* Description with prominent Refine Button */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className="block text-xs font-medium text-[#172B4D]">Complaint Description</label>
                <div className="flex items-center gap-2">
                  {originalDescription !== null && (
                    <button
                      type="button"
                      onClick={() => {
                        setDescription(originalDescription);
                        setOriginalDescription(null);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-medium text-slate-600"
                    >
                      <Undo2 className="w-3 h-3" /> Restore Original
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={refiningDesc || description.trim().length < 5}
                    onClick={handleRefineDescription}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#155EEF] hover:bg-[#0E4BD1] text-white text-xs font-semibold shadow-xs transition-colors disabled:opacity-40"
                  >
                    <Wand2 className="w-3.5 h-3.5" />
                    {refiningDesc ? 'Refining…' : 'Refine with AI'}
                  </button>
                </div>
              </div>
              <textarea
                required
                rows={6}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Write what happened in plain everyday words, then click 'Refine with AI' to polish it into a clear formal complaint…"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#155EEF]/20 focus:border-[#155EEF]"
              />
            </div>

            {/* Inline VirusTotal URL Scan */}
            <div className="pt-2 border-t border-slate-100 space-y-2.5">
              <label className="block text-xs font-semibold text-[#172B4D]">
                Suspicious Link, Domain, IP or File Hash (optional — VirusTotal Scan)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={submittedUrl}
                  onChange={(e) => setSubmittedUrl(e.target.value)}
                  placeholder="https://suspicious-example.com"
                  className="flex-1 px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono"
                />
                <button
                  type="button"
                  disabled={vtLoading || !submittedUrl.trim()}
                  onClick={() => runVirusTotalScan()}
                  className="px-3.5 py-2 rounded-lg bg-[#172B4D] hover:bg-[#1e3a68] text-white text-xs font-medium inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Search className="w-3.5 h-3.5" />
                  {vtLoading ? 'Scanning…' : 'Scan Safely'}
                </button>
              </div>
              {vtReport && <VirusTotalCard report={vtReport} compact />}
            </div>

            {/* Evidence Upload */}
            <div className="pt-2 border-t border-slate-100 space-y-2">
              <label className="block text-xs font-semibold text-[#172B4D]">
                Attach Evidence (Private Storage · Max 5 MB each)
              </label>
              <label className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 hover:bg-[#F4F8FF] hover:border-[#155EEF] text-xs font-medium text-slate-600 cursor-pointer">
                <Upload className="w-4 h-4 text-[#155EEF]" />
                PNG, JPG, WEBP, PDF, or TXT screenshots
                <input type="file" multiple accept=".png,.jpg,.jpeg,.webp,.pdf,.txt" onChange={handleFileChange} className="hidden" />
              </label>
              {files.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {files.map((f, i) => (
                    <span key={i} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 text-[#155EEF] text-xs border border-blue-100">
                      <span className="truncate max-w-[160px]">{f.name}</span>
                      <button type="button" onClick={() => setFiles((prev) => prev.filter((_, idx) => idx !== i))}>
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Auto-Mail Destination Preview (from Excel Support Directory) */}
            {routedContact && (
              <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200 flex items-start gap-2.5 text-xs">
                <Mail className="w-4 h-4 text-[#155EEF] shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-[#172B4D]">
                    Configured Auto-Mail Route (from Official Support Directory)
                  </div>
                  <div className="text-slate-700 mt-0.5">
                    {routedContact.name}{' '}
                    {routedContact.email && (
                      <span className="font-mono text-[#155EEF] font-semibold">({routedContact.email})</span>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Community Sharing & Authorization */}
            <div className="p-3.5 rounded-xl bg-[#F4F8FF] border border-blue-100 space-y-2.5">
              {!isSensitive && (
                <label className="flex items-start gap-2.5 cursor-pointer text-xs text-[#172B4D]">
                  <input
                    type="checkbox"
                    checked={isPublicCase}
                    onChange={(e) => setIsPublicCase(e.target.checked)}
                    className="mt-0.5 rounded border-slate-300 text-[#155EEF]"
                  />
                  <span>
                    Allow <strong>anonymized</strong> case in Community Solved Threads (hides your name, email & evidence) so verified users can help and future citizens see the step-by-step fix.
                  </span>
                </label>
              )}
              <label className="flex items-start gap-2.5 cursor-pointer text-xs text-[#172B4D]">
                <input
                  type="checkbox"
                  checked={authorizationConfirmed}
                  onChange={(e) => setAuthorizationConfirmed(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-[#155EEF]"
                />
                <span>
                  <strong>I authorize HandoffSec</strong> to forward this structured notice to{' '}
                  <strong>{routedContact?.name || `${platform} Grievance Officer`}</strong> and log dispatch proof. (Email dispatch does not replace calling <strong>1930</strong> or official NCRP registration.)
                </span>
              </label>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#155EEF] hover:bg-[#0E4BD1] text-white text-sm font-semibold shadow-sm transition-colors disabled:opacity-60"
            >
              <ShieldCheck className="w-4 h-4" />
              {submitting ? 'Submitting Complaint…' : 'Submit Formal Complaint'}
            </button>
            <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              Creates unique tracking ID, AI cluster label, and dispatch proof immediately
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
