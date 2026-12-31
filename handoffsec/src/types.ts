export type UserRole = 'user' | 'admin';

export interface User {
  _id: string;
  name: string;
  email: string;
  role: UserRole;
  isVerified?: boolean;
  verificationBadge?: 'Verified Citizen' | 'Cyber Authority' | 'Security Volunteer' | '';
  phone?: string;
  organization?: string;
  createdAt?: string;
}

export interface EvidenceFile {
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  uploadedAt: string;
}

export interface VendorResult {
  name: string;
  result: string;
  category: 'malicious' | 'suspicious' | 'harmless' | 'undetected';
}

export interface VirusTotalReport {
  target: string;
  type: 'url' | 'domain' | 'ip' | 'hash';
  malicious: number;
  suspicious: number;
  harmless: number;
  undetected: number;
  totalEngines: number;
  threatStatus: string;
  scanStatus: string;
  mode: string;
  indicators?: string[];
  vendors?: VendorResult[];
  privacyNotice?: string;
  scannedAt: string;
}

export interface ResolutionStep {
  title: string;
  detail: string;
}

export interface ResolutionGuide {
  summary: string;
  steps: ResolutionStep[];
  officialLink?: string;
  helpfulCount?: number;
}

export interface FinancialFraudDetails {
  isFinancialFraud?: boolean;
  amountLost?: number;
  currency?: string;
  paymentMethod?: string;
  transactionId?: string;
  bankOrApp?: string;
  incidentDate?: string;
  state?: string;
  called1930?: boolean;
  ncrpFiled?: boolean;
  ncrpAckNumber?: string;
  contactPhone?: string;
  routedEmail?: string;
  routedOrganisation?: string;
}

export interface Complaint {
  _id: string;
  complaintId: string;
  userId?: { _id: string; name: string; email: string; phone?: string; isVerified?: boolean; verificationBadge?: string } | string;
  platform: string;
  platformGroup: string;
  category: string;
  isCustomCategory?: boolean;
  aiCluster?: string;
  title: string;
  description: string;
  aiSummary: string;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  status: 'Pending' | 'Under review' | 'Awaiting platform' | 'Escalated' | 'Resolved' | 'Closed';
  escalationStage:
    | 'Complaint Submitted'
    | 'Sent to Platform Grievance Authority'
    | 'Awaiting Platform Response'
    | 'Government Authority Escalation'
    | 'Resolution';
  evidence?: EvidenceFile[];
  submittedUrl?: string;
  virusTotalReport?: VirusTotalReport | null;
  flaggedThreat: boolean;
  authorizationConfirmed: boolean;
  authorizedAt?: string | null;
  platformAuthority?: string;
  routedEmail?: string;
  responseDeadlineAt?: string | null;
  platformResponse?: string;
  resolutionGuide?: ResolutionGuide;
  financialFraudDetails?: FinancialFraudDetails;
  isPublicCase?: boolean;
  isSensitive?: boolean;
  state?: string;
  upvoteCount?: number;
  upvotedByMe?: boolean;
  commentCount?: number;
  anonymizedCommunityView?: boolean;
  selfHelpTried?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CommentItem {
  _id: string;
  complaintId: string;
  authorId: string;
  authorName: string;
  authorRole: 'user' | 'admin' | 'system';
  authorVerified?: boolean;
  authorBadge?: string;
  message: string;
  visibility: 'public' | 'internal';
  isHelpfulTip?: boolean;
  upvoteCount?: number;
  upvotedByMe?: boolean;
  createdAt: string;
}

export interface EscalationItem {
  _id: string;
  complaintId: string | Partial<Complaint>;
  authority: string;
  authorityType: 'platform' | 'government' | 'internal';
  method: string;
  channel: string;
  status: string;
  proofRef: string;
  deliveryMode: 'smtp' | 'simulated-smtp' | 'manual';
  authorizedBy: string;
  notes: string;
  deadlineAt?: string | null;
  sentAt: string;
  responseAt?: string | null;
}

export interface SupportDirectoryEntry {
  _id: string;
  directoryType: 'government' | 'company';
  rank: number;
  name: string;
  category: string;
  email: string;
  contactRoute: string;
  description: string;
  estimatedResponsePotential: string;
  whyRankedHere: string;
  officialSource: string;
  businessRoute: string;
  purposeTag: string;
  state: string;
  autoMailCategories: string[];
  autoMailEnabled: boolean;
  cautionNote: string;
}

export interface AIClusterSummary {
  cluster: string;
  count: number;
  resolvedCount: number;
  resolutionRate: number;
  rawCategories: string[];
  customCategoriesMerged: string[];
  platforms: string[];
  sampleIds: string[];
}

export interface SolutionArticle {
  _id?: string;
  slug: string;
  title: string;
  category: string;
  platform: string;
  summary: string;
  whyItHappens?: string[];
  steps: { title: string; detail: string }[];
  officialLinks: { label: string; url: string }[];
  whenToFile: string;
  estimatedTime?: string;
  views?: number;
}

export interface SecurityAdvisory {
  _id: string;
  title: string;
  severity: 'Info' | 'Medium' | 'High' | 'Critical';
  platform: string;
  summary: string;
  tips: string[];
  publishedAt: string;
}

export interface PlatformConfig {
  _id: string;
  platform: string;
  authorityName: string;
  grievanceEmail: string;
  supportUrl: string;
  responseDeadlineHours: number;
  escalationAuthority: string;
  notes: string;
}

export interface AnalyticsResponse {
  range: string;
  window: { start: string; end: string };
  kpis: {
    totalComplaints: number;
    pendingComplaints: number;
    resolvedComplaints: number;
    highRiskComplaints: number;
    flaggedThreats: number;
    pendingEscalations: number;
    resolutionRate: number;
  };
  platformBreakdown: { platform: string; shortName: string; complaints: number }[];
  trendingProblems: { rank: number; problem: string; count: number; previousCount: number; changePercent: number }[];
  statusBreakdown: { name: string; value: number }[];
  priorityBreakdown: { name: string; value: number }[];
  timeline: { date: string; complaints: number; resolved: number; highRisk: number }[];
  weeklyReport: {
    generatedAt: string;
    periodLabel: string;
    thisWeekCount: number;
    lastWeekCount: number;
    wowChangePercent: number;
    mostReportedPlatform: string;
    mostReportedPlatformCount: number;
    mostCommonCategory: string;
    mostCommonCategoryCount: number;
    flaggedMaliciousLinks: number;
    emergingThreats: string[];
    preventiveMeasures: string[];
  };
}

export interface AuditLogItem {
  _id: string;
  actorName: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId: string;
  details: string;
  createdAt: string;
}
