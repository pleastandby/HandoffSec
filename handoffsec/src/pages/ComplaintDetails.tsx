import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ChevronLeft,
  Send,
  ShieldAlert,
  Paperclip,
  MessageSquare,
  Sparkles,
  Clock,
  ArrowUpRight,
  Lock,
  CheckCircle2,
  Mail,
  ArrowBigUp,
  BadgeCheck,
  PhoneCall,
  ExternalLink,
  Plus,
  Trash2,
  BookOpen,
} from 'lucide-react';
import { apiRequest, evidenceUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import type { Complaint, CommentItem, EscalationItem, PlatformConfig, ResolutionStep } from '../types';
import { PriorityBadge, StatusBadge, formatDateTime } from '../components/Badges';
import { EscalationTimeline } from '../components/EscalationTimeline';
import { VirusTotalCard } from '../components/VirusTotalCard';

export function ComplaintDetails() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [escalations, setEscalations] = useState<EscalationItem[]>([]);
  const [platformConfig, setPlatformConfig] = useState<PlatformConfig | null>(null);
  const [autoMailTarget, setAutoMailTarget] = useState<{ name: string; email: string; officialSource?: string } | null>(null);
  const [canComment, setCanComment] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [banner, setBanner] = useState(
    searchParams.get('created') === '1'
      ? 'Complaint submitted successfully! Your tracking ID, AI cluster label, and status timeline are live below.'
      : ''
  );

  // Comment form
  const [commentText, setCommentText] = useState('');
  const [visibility, setVisibility] = useState<'public' | 'internal'>('public');
  const [isHelpfulTip, setIsHelpfulTip] = useState(false);
  const [postingComment, setPostingComment] = useState(false);

  // Admin status & resolution guide editor
  const [statusVal, setStatusVal] = useState('');
  const [stageVal, setStageVal] = useState('');
  const [priorityVal, setPriorityVal] = useState('');
  const [platformResponseVal, setPlatformResponseVal] = useState('');
  const [isPublicVal, setIsPublicVal] = useState(false);
  const [guideSummary, setGuideSummary] = useState('');
  const [guideLink, setGuideLink] = useState('');
  const [guideSteps, setGuideSteps] = useState<ResolutionStep[]>([]);
  const [savingStatus, setSavingStatus] = useState(false);

  // Escalation modal
  const [showEscalate, setShowEscalate] = useState(false);
  const [escType, setEscType] = useState<'platform' | 'government'>('government');
  const [escNotes, setEscNotes] = useState('');
  const [escAuth, setEscAuth] = useState(false);
  const [escalating, setEscalating] = useState(false);

  const load = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await apiRequest<{
        complaint: Complaint;
        comments: CommentItem[];
        escalations: EscalationItem[];
        platformConfig: PlatformConfig | null;
        autoMailTarget: { name: string; email: string; officialSource?: string } | null;
        permissions?: { canComment: boolean };
      }>(`/api/complaints/${id}`);

      setComplaint(data.complaint);
      setComments(data.comments || []);
      setEscalations(data.escalations || []);
      setPlatformConfig(data.platformConfig || null);
      setAutoMailTarget(data.autoMailTarget || null);
      setCanComment(Boolean(data.permissions?.canComment ?? true));

      setStatusVal(data.complaint.status);
      setStageVal(data.complaint.escalationStage);
      setPriorityVal(data.complaint.priority);
      setPlatformResponseVal(data.complaint.platformResponse || '');
      setIsPublicVal(Boolean(data.complaint.isPublicCase));
      setGuideSummary(data.complaint.resolutionGuide?.summary || '');
      setGuideLink(data.complaint.resolutionGuide?.officialLink || '');
      setGuideSteps(data.complaint.resolutionGuide?.steps || []);
    } catch (err: any) {
      setError(err.message || 'Complaint not found.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleUpvoteComplaint = async () => {
    if (!complaint) return;
    const res = await apiRequest<{ upvoted: boolean; upvoteCount: number; helpfulCount: number }>(
      `/api/complaints/${complaint.complaintId}/upvote`,
      { method: 'POST' }
    );
    setComplaint({
      ...complaint,
      upvotedByMe: res.upvoted,
      upvoteCount: res.upvoteCount,
      resolutionGuide: {
        summary: complaint.resolutionGuide?.summary || '',
        steps: complaint.resolutionGuide?.steps || [],
        officialLink: complaint.resolutionGuide?.officialLink || '',
        helpfulCount: res.helpfulCount,
      },
    });
  };

  const handleUpvoteComment = async (commentId: string) => {
    if (!complaint) return;
    const res = await apiRequest<{ upvoted: boolean; upvoteCount: number }>(
      `/api/complaints/${complaint.complaintId}/comments/${commentId}/upvote`,
      { method: 'POST' }
    );
    setComments((prev) =>
      prev.map((c) => (c._id === commentId ? { ...c, upvotedByMe: res.upvoted, upvoteCount: res.upvoteCount } : c))
    );
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim() || !complaint) return;
    setPostingComment(true);
    setError('');
    try {
      await apiRequest(`/api/complaints/${complaint.complaintId}/comments`, {
        method: 'POST',
        body: JSON.stringify({ message: commentText.trim(), visibility, isHelpfulTip }),
      });
      setCommentText('');
      setIsHelpfulTip(false);
      await load();
    } catch (err: any) {
      setError(err.message || 'Failed to add comment.');
    } finally {
      setPostingComment(false);
    }
  };

  const handleUpdateStatus = async () => {
    if (!complaint) return;
    setSavingStatus(true);
    setBanner('');
    setError('');
    try {
      await apiRequest(`/api/complaints/${complaint.complaintId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: statusVal,
          escalationStage: stageVal,
          priority: priorityVal,
          platformResponse: platformResponseVal,
          isPublicCase: isPublicVal,
          resolutionGuide: {
            summary: guideSummary,
            officialLink: guideLink,
            steps: guideSteps.filter((s) => s.title.trim() && s.detail.trim()),
          },
        }),
      });
      setBanner('Case status, resolution guide, and audit trail updated.');
      await load();
    } catch (err: any) {
      setError(err.message || 'Failed to update complaint.');
    } finally {
      setSavingStatus(false);
    }
  };

  const handleEscalate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!complaint || !escAuth) return;
    setEscalating(true);
    setError('');
    try {
      const res = await apiRequest<{ disclaimer?: string }>(
        `/api/complaints/${complaint.complaintId}/escalate`,
        {
          method: 'POST',
          body: JSON.stringify({
            authorityType: escType,
            authorizationConfirmed: true,
            notes: escNotes,
          }),
        }
      );
      setShowEscalate(false);
      setEscAuth(false);
      setEscNotes('');
      setBanner(res.disclaimer || 'Escalation dispatched from configured Support Directory.');
      await load();
    } catch (err: any) {
      setError(err.message || 'Escalation failed.');
    } finally {
      setEscalating(false);
    }
  };

  if (loading) {
    return <div className="hs-card p-10 text-center text-sm text-slate-500">Loading case details…</div>;
  }

  if (!complaint) {
    return (
      <div className="hs-card p-10 text-center">
        <p className="text-sm font-medium text-red-600">{error || 'Complaint not found.'}</p>
        <button onClick={() => navigate(-1)} className="mt-3 text-xs font-semibold text-[#155EEF] hover:underline">
          Go back
        </button>
      </div>
    );
  }

  const reporter = typeof complaint.userId === 'object' ? complaint.userId : null;
  const hasFinancialFraud = Boolean(
    complaint.financialFraudDetails?.isFinancialFraud || /financial|scam/i.test(complaint.category)
  );
  const guide = complaint.resolutionGuide;
  const hasGuideSteps = Boolean(guide?.steps && guide.steps.length > 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <button
          onClick={() => navigate(isAdmin ? '/admin/complaints' : complaint.anonymizedCommunityView ? '/community' : '/complaints')}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#155EEF] self-start"
        >
          <ChevronLeft className="w-4 h-4" />
          Back
        </button>
        {!complaint.anonymizedCommunityView && (
          <button
            onClick={() => setShowEscalate(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#172B4D] hover:bg-[#1e3a68] text-white text-xs font-medium self-start sm:self-auto"
          >
            <ArrowUpRight className="w-4 h-4" />
            Escalate via Support Directory
          </button>
        )}
      </div>

      {banner && (
        <div className="px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex items-start gap-2.5">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <span>{banner}</span>
        </div>
      )}

      {error && (
        <div className="px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">{error}</div>
      )}

      {/* Financial Fraud 1930 Emergency CTA */}
      {hasFinancialFraud && !complaint.anonymizedCommunityView && (
        <div className="rounded-xl bg-red-600 text-white p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-sm">
          <div className="flex items-start gap-3">
            <PhoneCall className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <div className="text-sm font-bold">National Cyber Helpline — Dial 1930 for Money Fraud</div>
              <div className="text-xs text-red-100 mt-0.5">
                {complaint.financialFraudDetails?.amountLost
                  ? `Reported amount: ₹${complaint.financialFraudDetails.amountLost.toLocaleString()} (${complaint.financialFraudDetails.paymentMethod || 'Payment'}). `
                  : ''}
                File immediately on cybercrime.gov.in — email escalation does not replace emergency 1930 reporting.
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a href="tel:1930" className="px-3.5 py-1.5 rounded-lg bg-white text-red-700 font-bold text-xs">
              Call 1930
            </a>
            <a
              href="https://cybercrime.gov.in"
              target="_blank"
              rel="noreferrer"
              className="px-3.5 py-1.5 rounded-lg bg-red-800 hover:bg-red-900 text-white font-semibold text-xs inline-flex items-center gap-1"
            >
              NCRP Portal <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      )}

      {/* Header + Timeline */}
      <div className="hs-card p-6 space-y-5">
        <div className="flex gap-4 items-start">
          {/* Reddit-style upvote */}
          <button
            type="button"
            onClick={handleUpvoteComplaint}
            className={`flex flex-col items-center justify-center w-12 py-2.5 rounded-xl border shrink-0 transition-colors ${
              complaint.upvotedByMe
                ? 'bg-blue-50 border-[#155EEF] text-[#155EEF]'
                : 'bg-slate-50 border-slate-200 text-slate-500 hover:border-blue-300 hover:text-[#155EEF]'
            }`}
            title="Mark this case / solution as helpful"
          >
            <ArrowBigUp className="w-5 h-5" />
            <span className="text-xs font-bold tabular-nums">
              {complaint.resolutionGuide?.helpfulCount ?? complaint.upvoteCount ?? 0}
            </span>
          </button>

          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-sm font-bold text-[#155EEF] bg-blue-50 px-2.5 py-0.5 rounded-lg border border-blue-100">
                {complaint.complaintId}
              </span>
              <PriorityBadge priority={complaint.priority} />
              <StatusBadge status={complaint.status} />
              {complaint.aiCluster && (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-[#F4F8FF] text-[#155EEF] border border-blue-100">
                  <Sparkles className="w-3 h-3" /> {complaint.aiCluster}
                </span>
              )}
              {complaint.isCustomCategory && (
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
                  Custom: {complaint.category}
                </span>
              )}
              {complaint.flaggedThreat && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 bg-red-50 px-2.5 py-0.5 rounded-full border border-red-200">
                  <ShieldAlert className="w-3.5 h-3.5" /> Threat Flagged
                </span>
              )}
              {complaint.isSensitive && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-purple-700 bg-purple-50 px-2.5 py-0.5 rounded-full border border-purple-200">
                  <Lock className="w-3 h-3" /> Confidential
                </span>
              )}
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#172B4D]">{complaint.title}</h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
              <span>Platform: <strong className="text-[#172B4D]">{complaint.platform}</strong></span>
              <span>Category: <strong className="text-[#172B4D]">{complaint.category}</strong></span>
              <span>Submitted: <strong className="text-[#172B4D]">{formatDateTime(complaint.createdAt)}</strong></span>
              {isAdmin && reporter && (
                <span>Citizen: <strong className="text-[#172B4D]">{reporter.name}</strong> ({reporter.email})</span>
              )}
              {complaint.anonymizedCommunityView && (
                <span className="text-[#155EEF] font-medium">Anonymized Community Thread</span>
              )}
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100">
          <EscalationTimeline currentStage={complaint.escalationStage} status={complaint.status} />
        </div>
      </div>

      {/* REDDIT-STYLE 2-COLUMN LAYOUT: Thread + Sticky Side Solution Guide */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Main Thread */}
        <div className="lg:col-span-7 space-y-6">
          {complaint.aiSummary && (
            <div className="hs-card p-5 bg-[#F4F8FF] border-blue-100">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#155EEF] uppercase tracking-wider mb-1.5">
                <Sparkles className="w-4 h-4" /> AI-Generated Summary
              </div>
              <p className="text-sm text-[#172B4D] leading-relaxed">{complaint.aiSummary}</p>
            </div>
          )}

          {!complaint.anonymizedCommunityView && (
            <div className="hs-card p-6 space-y-3">
              <h2 className="text-base font-semibold text-[#172B4D]">Complaint Description</h2>
              <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">{complaint.description}</p>
              {complaint.platformResponse && (
                <div className="mt-4 p-4 rounded-xl bg-emerald-50 border border-emerald-200">
                  <div className="text-xs font-semibold text-emerald-800 mb-1">Official Resolution / Response</div>
                  <p className="text-sm text-emerald-900">{complaint.platformResponse}</p>
                </div>
              )}
            </div>
          )}

          {complaint.virusTotalReport && !complaint.anonymizedCommunityView && (
            <div className="space-y-2">
              <h2 className="text-base font-semibold text-[#172B4D]">VirusTotal Threat Intelligence</h2>
              <VirusTotalCard report={complaint.virusTotalReport} />
            </div>
          )}

          {complaint.evidence && complaint.evidence.length > 0 && !complaint.anonymizedCommunityView && (
            <div className="hs-card p-6 space-y-3">
              <h2 className="text-base font-semibold text-[#172B4D] flex items-center gap-2">
                <Paperclip className="w-4 h-4 text-[#155EEF]" /> Attached Evidence (Private)
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {complaint.evidence.map((ev) => (
                  <a
                    key={ev.filename}
                    href={evidenceUrl(complaint.complaintId, ev.filename)}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 hover:border-[#155EEF] hover:bg-[#F4F8FF]"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#172B4D] truncate">{ev.originalName}</div>
                      <div className="text-[11px] text-slate-500">{Math.round(ev.size / 1024)} KB</div>
                    </div>
                    <Lock className="w-4 h-4 text-[#155EEF] shrink-0" />
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Reddit-style Verified Comments Thread */}
          <div className="hs-card overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#172B4D] flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-[#155EEF]" />
                Verified Discussion & Updates
              </h2>
              <span className="text-xs text-slate-500">{comments.length} comments</span>
            </div>

            <div className="divide-y divide-slate-100">
              {comments.length === 0 ? (
                <div className="p-6 text-sm text-slate-500">No comments yet — be the first verified user to share a helpful tip!</div>
              ) : (
                comments.map((cm) => (
                  <div
                    key={cm._id}
                    className={`p-5 flex gap-3.5 ${
                      cm.visibility === 'internal'
                        ? 'bg-amber-50/50'
                        : cm.isHelpfulTip
                        ? 'bg-emerald-50/40'
                        : 'bg-white'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleUpvoteComment(cm._id)}
                      className={`flex flex-col items-center justify-start pt-1 w-8 shrink-0 ${
                        cm.upvotedByMe ? 'text-[#155EEF]' : 'text-slate-400 hover:text-[#155EEF]'
                      }`}
                    >
                      <ArrowBigUp className="w-5 h-5" />
                      <span className="text-[11px] font-bold">{cm.upvoteCount || 0}</span>
                    </button>

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-bold text-[#172B4D]">{cm.authorName}</span>
                          {cm.authorVerified && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-blue-50 text-[#155EEF] border border-blue-200">
                              <BadgeCheck className="w-3 h-3" />
                              {cm.authorBadge || 'Verified'}
                            </span>
                          )}
                          {cm.isHelpfulTip && (
                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                              Helpful Tip
                            </span>
                          )}
                          {cm.visibility === 'internal' && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                              <Lock className="w-2.5 h-2.5" /> Internal Note
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-slate-400">{formatDateTime(cm.createdAt)}</span>
                      </div>
                      <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">{cm.message}</p>
                    </div>
                  </div>
                ))
              )}
            </div>

            {canComment ? (
              <form onSubmit={handleAddComment} className="p-5 bg-slate-50 border-t border-slate-100 space-y-3">
                <textarea
                  rows={3}
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder={
                    isAdmin
                      ? 'Post an official update, helpful tip, or internal note…'
                      : 'Share a helpful comment, recovery tip, or update…'
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#155EEF]/20"
                />
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    {isAdmin && (
                      <>
                        <label className="inline-flex items-center gap-1.5 cursor-pointer">
                          <input type="radio" name="vis" checked={visibility === 'public'} onChange={() => setVisibility('public')} />
                          Public
                        </label>
                        <label className="inline-flex items-center gap-1.5 cursor-pointer text-amber-800 font-medium">
                          <input type="radio" name="vis" checked={visibility === 'internal'} onChange={() => setVisibility('internal')} />
                          Internal note
                        </label>
                      </>
                    )}
                    <label className="inline-flex items-center gap-1.5 cursor-pointer text-emerald-700 font-medium">
                      <input type="checkbox" checked={isHelpfulTip} onChange={(e) => setIsHelpfulTip(e.target.checked)} />
                      Mark as helpful solution tip
                    </label>
                  </div>
                  <button
                    type="submit"
                    disabled={postingComment || !commentText.trim()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#155EEF] hover:bg-[#0E4BD1] text-white text-xs font-semibold disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" /> Post Comment
                  </button>
                </div>
              </form>
            ) : (
              <div className="p-4 bg-amber-50 border-t border-amber-100 text-xs text-amber-900 flex items-center gap-2">
                <Lock className="w-4 h-4 shrink-0" />
                Only verified users can post comments on public community threads. Ask an admin to verify your account in Settings.
              </div>
            )}
          </div>
        </div>

        {/* Right Sticky Sidebar: Step-by-Step Solution Guide (Reddit-style!) + Admin Status Editor */}
        <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-20">
          {/* Reddit-style Step-by-Step Resolution Guide Card */}
          <div className="hs-card overflow-hidden border-emerald-200">
            <div className="px-5 py-3.5 bg-emerald-600 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4" />
                <h3 className="text-sm font-bold">How to Solve This (Step-by-Step)</h3>
              </div>
              {hasGuideSteps && (
                <span className="text-[11px] bg-white/20 px-2 py-0.5 rounded-full font-semibold">
                  {guide!.helpfulCount || 0} found helpful
                </span>
              )}
            </div>
            <div className="p-5 space-y-4">
              {hasGuideSteps ? (
                <>
                  {guide?.summary && <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">{guide.summary}</p>}
                  <ol className="space-y-3">
                    {guide!.steps.map((st, idx) => (
                      <li key={idx} className="flex items-start gap-3 p-3 rounded-xl bg-emerald-50/50 border border-emerald-100">
                        <span className="w-6 h-6 rounded-full bg-emerald-600 text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                          {idx + 1}
                        </span>
                        <div>
                          <div className="text-xs font-bold text-[#172B4D]">{st.title}</div>
                          <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{st.detail}</p>
                        </div>
                      </li>
                    ))}
                  </ol>
                  {guide?.officialLink && (
                    <a
                      href={guide.officialLink}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#155EEF] hover:underline"
                    >
                      Open Official Support Link <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </>
              ) : (
                <div className="text-xs text-slate-500 leading-relaxed">
                  {complaint.status === 'Resolved'
                    ? 'Marked resolved — an investigator can publish step-by-step fix instructions below.'
                    : 'This issue is still being handled. Once resolved, the verified step-by-step fix will appear right here for everyone facing the same problem.'}
                </div>
              )}
            </div>
          </div>

          {/* Admin Status Tracking & Resolution Guide Builder */}
          {isAdmin && (
            <div className="hs-card p-5 space-y-4">
              <h3 className="text-sm font-bold text-[#172B4D] flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#155EEF]" />
                Admin Case Status & Solution Editor
              </h3>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">Case Status</label>
                  <select
                    value={statusVal}
                    onChange={(e) => setStatusVal(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-200 text-xs bg-white"
                  >
                    {['Pending', 'Under review', 'Awaiting platform', 'Escalated', 'Resolved', 'Closed'].map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">Priority</label>
                  <select
                    value={priorityVal}
                    onChange={(e) => setPriorityVal(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-200 text-xs bg-white"
                  >
                    {['Low', 'Medium', 'High', 'Critical'].map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">Lifecycle Stage</label>
                <select
                  value={stageVal}
                  onChange={(e) => setStageVal(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-lg border border-slate-200 text-xs bg-white"
                >
                  {[
                    'Complaint Submitted',
                    'Sent to Platform Grievance Authority',
                    'Awaiting Platform Response',
                    'Government Authority Escalation',
                    'Resolution',
                  ].map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">Response / Resolution Note</label>
                <textarea
                  rows={2}
                  value={platformResponseVal}
                  onChange={(e) => setPlatformResponseVal(e.target.value)}
                  placeholder="Official response or outcome…"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                />
              </div>

              {!complaint.isSensitive && (
                <label className="flex items-center gap-2 text-xs text-[#172B4D] cursor-pointer">
                  <input type="checkbox" checked={isPublicVal} onChange={(e) => setIsPublicVal(e.target.checked)} />
                  Publish anonymized thread & guide in Community Solved Cases
                </label>
              )}

              {/* Step-by-Step Guide Builder */}
              <div className="pt-3 border-t border-slate-100 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#172B4D]">Side Solution Guide Steps</span>
                  <button
                    type="button"
                    onClick={() => setGuideSteps((prev) => [...prev, { title: '', detail: '' }])}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#155EEF] hover:underline"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Step
                  </button>
                </div>
                <input
                  type="text"
                  value={guideSummary}
                  onChange={(e) => setGuideSummary(e.target.value)}
                  placeholder="Short resolution summary…"
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                />
                {guideSteps.map((st, idx) => (
                  <div key={idx} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={st.title}
                        onChange={(e) =>
                          setGuideSteps((prev) => prev.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x)))
                        }
                        placeholder={`Step ${idx + 1} title`}
                        className="flex-1 px-2 py-1 rounded border border-slate-200 bg-white text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => setGuideSteps((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-slate-400 hover:text-red-500 p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <input
                      type="text"
                      value={st.detail}
                      onChange={(e) =>
                        setGuideSteps((prev) => prev.map((x, i) => (i === idx ? { ...x, detail: e.target.value } : x)))
                      }
                      placeholder="Clear action instructions…"
                      className="w-full px-2 py-1 rounded border border-slate-200 bg-white text-xs"
                    />
                  </div>
                ))}
                <input
                  type="url"
                  value={guideLink}
                  onChange={(e) => setGuideLink(e.target.value)}
                  placeholder="Official support URL (optional)"
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                />
              </div>

              <button
                onClick={handleUpdateStatus}
                disabled={savingStatus}
                className="w-full py-2.5 rounded-lg bg-[#155EEF] hover:bg-[#0E4BD1] text-white text-xs font-semibold disabled:opacity-60"
              >
                {savingStatus ? 'Saving…' : 'Save Case Status & Solution Guide'}
              </button>
            </div>
          )}

          {/* Escalation History */}
          {!complaint.anonymizedCommunityView && (
            <div className="hs-card p-5 space-y-3">
              <h3 className="text-sm font-semibold text-[#172B4D] flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#155EEF]" />
                Escalation History & Proofs
              </h3>
              {escalations.length === 0 ? (
                <p className="text-xs text-slate-500">No dispatches logged yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {escalations.map((esc) => (
                    <div key={esc._id} className="p-3 rounded-xl bg-[#F4F8FF] border border-blue-100 space-y-1">
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="font-bold uppercase text-[#155EEF]">{esc.authorityType}</span>
                        <span className="text-slate-500">{esc.deliveryMode}</span>
                      </div>
                      <div className="text-xs font-semibold text-[#172B4D]">{esc.authority}</div>
                      <div className="text-[11px] font-mono text-slate-600 truncate">{esc.channel}</div>
                      <div className="text-[10px] font-mono text-slate-700 bg-white px-2 py-0.5 rounded border border-slate-200 truncate">
                        Proof: {esc.proofRef}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Escalation Modal */}
      {showEscalate && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleEscalate} className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <h3 className="text-lg font-bold text-[#172B4D]">Authorize External Escalation</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Emails are auto-routed from your configured official Support Directory. Dispatch proof does not replace calling <strong>1930</strong> or official NCRP registration.
            </p>
            <div className="space-y-2">
              <label className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 cursor-pointer">
                <input type="radio" checked={escType === 'government'} onChange={() => setEscType('government')} className="mt-0.5" />
                <div>
                  <div className="text-xs font-semibold text-[#172B4D]">
                    {autoMailTarget?.name || 'Kerala Cyber Crime Police (Nodal Officer)'}
                  </div>
                  <div className="text-[11px] font-mono text-[#155EEF]">
                    {autoMailTarget?.email || 'spcyberops.pol@kerala.gov.in'}
                  </div>
                </div>
              </label>
              <label className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 cursor-pointer">
                <input type="radio" checked={escType === 'platform'} onChange={() => setEscType('platform')} className="mt-0.5" />
                <div>
                  <div className="text-xs font-semibold text-[#172B4D]">
                    {platformConfig?.authorityName || `${complaint.platform} Grievance Officer`}
                  </div>
                  <div className="text-[11px] font-mono text-slate-500">
                    {platformConfig?.grievanceEmail || 'platform grievance desk'}
                  </div>
                </div>
              </label>
            </div>
            <textarea
              rows={3}
              value={escNotes}
              onChange={(e) => setEscNotes(e.target.value)}
              placeholder="Optional note or follow-up reason…"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
            />
            <label className="flex items-start gap-2 text-xs text-[#172B4D] cursor-pointer">
              <input type="checkbox" checked={escAuth} onChange={(e) => setEscAuth(e.target.checked)} className="mt-0.5" />
              <span>I explicitly authorize this external dispatch and proof logging.</span>
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowEscalate(false)} className="px-4 py-2 rounded-lg text-xs text-slate-600 hover:bg-slate-100">
                Cancel
              </button>
              <button type="submit" disabled={!escAuth || escalating} className="px-4 py-2 rounded-lg bg-[#155EEF] text-white text-xs font-semibold disabled:opacity-50">
                {escalating ? 'Sending…' : 'Confirm & Dispatch'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
