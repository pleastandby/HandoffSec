import { SolutionArticle } from '../models/SolutionArticle.js';
import { Complaint } from '../models/Complaint.js';
import { SupportDirectory } from '../models/SupportDirectory.js';

const URL_REGEX = /https?:\/\/[^\s<>"{}|\\^`[\]]+/gi;
const DOMAIN_REGEX = /\b([a-z0-9-]+\.(?:xyz|top|click|shop|vip|info|ru|tk|ml|ga|cf|com|net|org|in)(?:\/[^\s]*)?)/gi;

export const STANDARD_CATEGORIES = [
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
];

function detectPlatform(text) {
  const lower = text.toLowerCase();
  if (lower.includes('instagram') || lower.includes('insta') || lower.includes('ig ')) return 'Instagram';
  if (lower.includes('facebook') || lower.includes('fb ') || lower.includes('meta page')) return 'Facebook';
  if (lower.includes('telegram') || lower.includes('tg group') || lower.includes('t.me/')) return 'Telegram';
  if (lower.includes('whatsapp') || lower.includes('wa ')) return 'WhatsApp';
  if (lower.includes('google') || lower.includes('gmail') || lower.includes('youtube') || lower.includes('gdrive')) return 'Google';
  if (lower.includes('sharechat')) return 'ShareChat';
  if (lower.includes('linkedin')) return 'LinkedIn';
  if (lower.includes('snapchat') || lower.includes('snap ')) return 'Snapchat';
  if (lower.includes('reddit')) return 'Reddit';
  if (lower.includes('discord')) return 'Discord';
  if (lower.includes('pinterest')) return 'Pinterest';
  if (lower.includes('twitter') || lower.includes('x.com')) return 'X (Twitter)';
  if (lower.includes('quora')) return 'Quora';
  if (lower.includes('josh')) return 'Josh';
  if (lower.includes('call') || lower.includes('phone') || lower.includes('sms') || lower.includes('missed call') || lower.includes('ivr')) return 'Phone / Call / SMS';
  if (lower.includes('upi') || lower.includes('bank') || lower.includes('paytm') || lower.includes('gpay') || lower.includes('phonepe') || lower.includes('credit card')) return 'Banking / UPI';
  return 'Others';
}

export function classifyToUnifiedCluster(text) {
  const lower = String(text || '').toLowerCase();
  if (
    lower.includes('sexual') ||
    lower.includes('harass') ||
    lower.includes('nude') ||
    lower.includes('intimate') ||
    lower.includes('sextort') ||
    lower.includes('stalk') ||
    lower.includes('abuse') ||
    lower.includes('blackmail') ||
    lower.includes('morphed') ||
    lower.includes('vulgar') ||
    lower.includes('obscene')
  ) {
    return { cluster: 'Sexual Harassment & Online Abuse', category: 'Sexual harassment', priority: 'Critical', solutionCategory: 'Sexual harassment & cyberstalking', escalationNeeded: true, sensitive: true };
  }
  if (
    lower.includes('fraud call') ||
    lower.includes('fake call') ||
    lower.includes('vishing') ||
    lower.includes('digital arrest') ||
    lower.includes('fake police') ||
    lower.includes('cbi call') ||
    lower.includes('customs call') ||
    lower.includes('kyc call') ||
    lower.includes('caller asked') ||
    lower.includes('robocall') ||
    lower.includes('spam call')
  ) {
    return { cluster: 'Fraud Calls & Vishing Scams', category: 'Fraud calls', priority: 'High', solutionCategory: 'Fraud calls & vishing', escalationNeeded: true, sensitive: false };
  }
  if (
    lower.includes('money') ||
    lower.includes('scam') ||
    lower.includes('fraud') ||
    lower.includes('upi') ||
    lower.includes('crypto') ||
    lower.includes('task') ||
    lower.includes('paid') ||
    lower.includes('lost rs') ||
    lower.includes('₹') ||
    lower.includes('$') ||
    lower.includes('deposit') ||
    lower.includes('bank') ||
    lower.includes('loan app') ||
    lower.includes('investment')
  ) {
    return { cluster: 'Online Financial Fraud & Scams', category: 'Financial scam', priority: 'Critical', solutionCategory: 'Online financial fraud', escalationNeeded: true, sensitive: false };
  }
  if (
    lower.includes('malware') ||
    lower.includes('ransomware') ||
    lower.includes('trojan') ||
    lower.includes('virus') ||
    lower.includes('spyware') ||
    lower.includes('apk') ||
    lower.includes('botnet') ||
    lower.includes('anydesk') ||
    lower.includes('remote access')
  ) {
    return { cluster: 'Malware & Device Compromise', category: 'Malware & device compromise', priority: 'High', solutionCategory: 'Malware & device compromise', escalationNeeded: true, sensitive: false };
  }
  if (
    lower.includes('data breach') ||
    lower.includes('leaked') ||
    lower.includes('privacy') ||
    lower.includes('dox') ||
    lower.includes('personal data') ||
    lower.includes('aadhaar') ||
    lower.includes('pan card')
  ) {
    return { cluster: 'Data Breach & Privacy Violations', category: 'Data breach / privacy violation', priority: 'High', solutionCategory: 'Identity theft', escalationNeeded: true, sensitive: true };
  }
  if (
    lower.includes('phish') ||
    lower.includes('suspicious link') ||
    lower.includes('fake link') ||
    lower.includes('scam link') ||
    lower.includes('fake website') ||
    /https?:\/\//i.test(text)
  ) {
    return { cluster: 'Phishing Links & Fake Websites', category: 'Phishing links', priority: 'High', solutionCategory: 'Phishing and malicious links', escalationNeeded: true, sensitive: false };
  }
  if (
    lower.includes('hack') ||
    lower.includes('hijack') ||
    lower.includes('stolen') ||
    lower.includes('otp') ||
    lower.includes('took over') ||
    lower.includes('changed my password') ||
    lower.includes('locked me out') ||
    lower.includes('account takeover')
  ) {
    return { cluster: 'Account Hacking & Takeover', category: 'Account hacked', priority: 'High', solutionCategory: 'Unauthorized account access', escalationNeeded: true, sensitive: false };
  }
  if (
    lower.includes('impersonat') ||
    lower.includes('fake profile') ||
    lower.includes('clone') ||
    lower.includes('identity') ||
    lower.includes('using my photo')
  ) {
    return { cluster: 'Identity Theft & Impersonation', category: 'Identity theft', priority: 'High', solutionCategory: 'Identity theft', escalationNeeded: true, sensitive: false };
  }
  if (
    lower.includes('disabled') ||
    lower.includes('suspend') ||
    lower.includes('banned') ||
    lower.includes('restricted') ||
    lower.includes('deactivated') ||
    lower.includes('blocked my account') ||
    lower.includes('shadowban') ||
    lower.includes('lockout')
  ) {
    return { cluster: 'Account Disabled / Suspended', category: 'Account disabled', priority: 'Medium', solutionCategory: 'Social media restrictions', escalationNeeded: false, sensitive: false };
  }
  if (lower.includes('login') || lower.includes('access') || lower.includes('unknown device') || lower.includes('alert') || lower.includes('session')) {
    return { cluster: 'Unauthorized Account Access', category: 'Unauthorized account access', priority: 'High', solutionCategory: 'Unauthorized account access', escalationNeeded: true, sensitive: false };
  }
  return { cluster: 'General Digital Grievances', category: 'Unauthorized account access', priority: 'Medium', solutionCategory: 'Account recovery', escalationNeeded: false, sensitive: false };
}

function extractUrl(text) {
  URL_REGEX.lastIndex = 0;
  const full = text.match(URL_REGEX);
  if (full && full[0]) return full[0].replace(/[.,;)]$/, '');
  const dom = text.match(DOMAIN_REGEX);
  if (
    dom &&
    dom[0] &&
    !['instagram.com', 'facebook.com', 'google.com', 'whatsapp.com', 'telegram.org', 'cybercrime.gov.in'].some((safe) =>
      dom[0].includes(safe)
    )
  ) {
    return `http://${dom[0].replace(/[.,;)]$/, '')}`;
  }
  return '';
}

function buildSmartFollowUps(platform, category, fullText) {
  const lower = fullText.toLowerCase();
  const questions = [];
  if (platform === 'Others') questions.push('Which app, platform, phone number, or website was involved?');
  if (category === 'Financial scam') {
    if (!lower.includes('1930')) questions.push('Have you already called 1930 or filed at cybercrime.gov.in?');
    if (!lower.includes('utr') && !lower.includes('transaction')) questions.push('Do you have the UTR / transaction ID and bank name?');
  } else if (category === 'Fraud calls') {
    questions.push('What phone number called you and what did they claim (bank/police/KYC)?');
    questions.push('Did you share any OTP, install an app, or transfer money?');
  } else if (category === 'Sexual harassment') {
    questions.push('Do you have screenshots of the messages, profile URL, or threats (kept strictly private)?');
    questions.push('Are you currently safe, and would you like immediate escalation to Kerala Cyber Crime Police / NCRP?');
  } else if (category === 'Account disabled') {
    if (!lower.includes('appeal')) questions.push('Have you submitted the official in-app "Request a Review" appeal yet?');
  } else if (category === 'Account hacked' || category === 'Unauthorized account access') {
    questions.push('Do you still have access to the linked email or phone number?');
  }
  return questions.slice(0, 2);
}

// Auto-select the best official email from the imported Excel/SupportDirectory
export async function resolveAutoMailContact({ category, state = 'Kerala', platform = '' }) {
  const catLower = String(category || '').toLowerCase();
  const stateLower = String(state || 'Kerala').toLowerCase();

  // Check government nodal contacts first for operational/cybercrime categories
  const isSeriousCyber =
    /financial|scam|fraud|harass|sexual|identity|hack|malware|breach|phish|vulnerab/.test(catLower);

  if (isSeriousCyber) {
    // 1. Vulnerability disclosure -> CERT-In vdisclose
    if (/vulnerab/.test(catLower)) {
      const v = await SupportDirectory.findOne({ purposeTag: 'vulnerability', autoMailEnabled: true }).lean();
      if (v) return v;
    }
    // 2. Malware / botnet / technical incident -> CERT-In Incident Response or CSK
    if (/malware|ransomware|botnet|breach/.test(catLower)) {
      const inc = await SupportDirectory.findOne({ purposeTag: 'incident', autoMailEnabled: true }).lean();
      if (inc) return inc;
    }
    // 3. State-specific nodal officer (Kerala / Andhra Pradesh from Excel sheet)
    const stateNodal = await SupportDirectory.findOne({
      directoryType: 'government',
      purposeTag: 'nodal',
      autoMailEnabled: true,
      state: new RegExp(stateLower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'),
    }).lean();
    if (stateNodal) return stateNodal;

    // 4. Fallback to I4C national coordination
    const i4c = await SupportDirectory.findOne({ purposeTag: 'coordination', autoMailEnabled: true }).lean();
    if (i4c) return i4c;
  }

  // Check company directory for matching platform if it has a public email
  if (platform) {
    const company = await SupportDirectory.findOne({
      directoryType: 'company',
      name: new RegExp(platform.split(' ')[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'),
      email: { $ne: '' },
    }).lean();
    if (company) return company;
  }

  // Default to rank #1 nodal officer
  return SupportDirectory.findOne({ directoryType: 'government', autoMailEnabled: true }).sort({ rank: 1 }).lean();
}

async function callGeminiJSON(prompt) {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) return null;

  const preferred = (process.env.GEMINI_MODEL || 'gemini-3-flash-preview').trim();
  const candidates = Array.from(new Set([preferred, 'gemini-3-flash-preview', 'gemini-3.1-flash-lite', 'gemini-flash-latest']));

  let lastErr = null;
  for (const model of candidates) {
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 15000);
      let res;
      try {
        res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: 'application/json', temperature: 0.2 },
          }),
        });
      } finally {
        clearTimeout(timer);
      }

      if (!res.ok) {
        const body = await res.text();
        lastErr = new Error(`${model} HTTP ${res.status}: ${body.slice(0, 180)}`);
        console.warn(`[AI] Gemini model ${model} failed (${res.status}), trying next fallback...`);
        continue;
      }

      const d = await res.json();
      const rawText = d?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
      if (!cleaned) continue;
      const parsed = JSON.parse(cleaned);
      return { data: parsed, model };
    } catch (err) {
      lastErr = err;
      console.warn(`[AI] Gemini ${model} error:`, err.message);
    }
  }
  if (lastErr) console.warn('[AI] All Gemini models failed, using smart engine:', lastErr.message);
  return null;
}

export async function refineDescriptionOnly({ description, platform = '', category = '', title = '' }) {
  const raw = String(description || '').trim();
  const detected = classifyToUnifiedCluster(`${title} ${category} ${raw}`);
  const finalPlatform = platform || detectPlatform(raw);
  const finalCategory = category || detected.category;
  const extractedUrl = extractUrl(raw);

  // Try live Gemini LLM with automatic model fallback
  const geminiRes = await callGeminiJSON(
    `Rewrite this citizen cybercrime/digital grievance complaint description into a clear, factual, formal complaint report preserving EVERY user fact without inventing anything. Return STRICT JSON only: {"refinedDescription":"...","suggestedTitle":"...","aiSummary":"..."}.\nPlatform: ${finalPlatform}\nCategory: ${finalCategory}\nRaw text: ${raw}`
  );
  if (geminiRes?.data?.refinedDescription) {
    const parsed = geminiRes.data;
    return {
      mode: `llm-gemini (${geminiRes.model})`,
      refinedDescription: parsed.refinedDescription,
      suggestedTitle: parsed.suggestedTitle || title || `${finalCategory} reported involving ${finalPlatform}`,
      aiSummary: parsed.aiSummary || '',
      aiCluster: detected.cluster,
      suggestedPriority: detected.priority,
      isSensitive: detected.sensitive,
      extractedUrl,
    };
  }

  // Polished deterministic refinement (preserves exact user facts, improves clarity & structure)
  const firstSentence = raw.replace(/\s+/g, ' ').trim();
  const capitalized = firstSentence.charAt(0).toUpperCase() + firstSentence.slice(1);
  const withPeriod = /[.!?]$/.test(capitalized) ? capitalized : `${capitalized}.`;

  const actionAdvice =
    finalCategory === 'Financial scam'
      ? 'Immediate tracing of the payment trail, freezing of beneficiary accounts, and formal acknowledgement are requested. (Emergency: call 1930 / file at cybercrime.gov.in.)'
      : finalCategory === 'Sexual harassment'
      ? 'Urgent review, preservation of offending account logs, content takedown, and appropriate lawful action are requested while maintaining complainant privacy.'
      : finalCategory === 'Fraud calls'
      ? 'Verification and blocking of the caller number, investigation of impersonation/vishing attempt, and preventive tracking are requested.'
      : 'Formal grievance review, restoration/protection of affected account or data, and a written status response within the prescribed timeframe are requested.';

  const refinedDescription = `Summary of Incident:\n${withPeriod}\n\nStructured Grievance Details:\n• Affected Platform / Channel: ${finalPlatform}\n• Issue Classification: ${finalCategory} (${detected.cluster})\n• Priority Assessment: ${detected.priority}${extractedUrl ? `\n• Suspicious URL / Indicator Noted: ${extractedUrl}` : ''}\n• Requested Resolution: ${actionAdvice}`;

  const suggestedTitle =
    title.trim() ||
    `${finalCategory} reported involving ${finalPlatform}`;

  const aiSummary = `Citizen reports a ${finalCategory.toLowerCase()} incident on ${finalPlatform} (${detected.cluster}, priority: ${detected.priority}). ${detected.sensitive ? 'Marked sensitive — handle with strict confidentiality.' : 'Prepared for structured review and tracking.'}`;

  return {
    mode: 'smart-engine',
    refinedDescription,
    suggestedTitle,
    aiSummary,
    aiCluster: detected.cluster,
    suggestedPriority: detected.priority,
    isSensitive: detected.sensitive,
    extractedUrl,
  };
}

export async function refineComplaintWithAI({ message, conversation = [] }) {
  const combinedUserText = [
    ...conversation.filter((m) => m.role === 'user').map((m) => m.content),
    message,
  ].join(' ');

  const platform = detectPlatform(combinedUserText);
  const detected = classifyToUnifiedCluster(combinedUserText);
  const extractedUrl = extractUrl(combinedUserText);
  const refined = await refineDescriptionOnly({
    description: combinedUserText,
    platform,
    category: detected.category,
  });

  const followUpQuestions = buildSmartFollowUps(platform, detected.category, combinedUserText);

  const solutions = await SolutionArticle.find({
    $or: [
      { platform },
      { category: detected.solutionCategory },
      { platform: 'All Platforms' },
    ],
  })
    .sort({ views: -1 })
    .limit(3)
    .lean();

  const routedContact = await resolveAutoMailContact({ category: detected.category, platform });

  // Use live Gemini for conversational reply + follow-up questions if available
  let assistantReply =
    detected.category === 'Financial scam'
      ? `I'm sorry this happened. Because money may be involved, please call the **National Cyber Helpline at 1930** and file at **cybercrime.gov.in** immediately — I have also opened the 1930 Financial Fraud CTA form on the right and drafted your structured report.`
      : detected.category === 'Sexual harassment'
      ? `You are not alone, and your report is treated as **strictly confidential & high priority**. I classified this under **${detected.cluster}**, prepared a clear complaint draft for you to review, and selected the official state cybercrime nodal contact for authorized escalation.`
      : detected.category === 'Fraud calls'
      ? `This looks like a **Fraud Call / Vishing** incident. Do not call the number back or share any OTP. I drafted your structured report and surfaced immediate safety steps below.`
      : `I understand. This looks like a **${detected.category}** issue on **${platform}** (group: **${detected.cluster}**, priority: **${detected.priority}**). ${
          detected.escalationNeeded
            ? 'I prepared a structured complaint draft on the right — you can edit anything or click Refine to polish it further.'
            : 'Please try the official self-help steps first; if unresolved, your structured draft is ready to submit.'
        }`;

  let finalFollowUps = followUpQuestions;
  let finalMode = refined.mode;
  const chatGemini = await callGeminiJSON(
    `You are HandoffSec AI, a warm, plain-language cybercrime helpdesk assistant. Respond in STRICT JSON: {"assistantReply":"2-3 empathetic plain-language sentences without jargon","followUpQuestions":["short question 1","short question 2"]}.\nDetected platform: ${platform}\nCategory: ${detected.category}\nCluster: ${detected.cluster}\nUser message: ${combinedUserText}`
  );
  if (chatGemini?.data?.assistantReply) {
    assistantReply = chatGemini.data.assistantReply;
    if (Array.isArray(chatGemini.data.followUpQuestions) && chatGemini.data.followUpQuestions.length > 0) {
      finalFollowUps = chatGemini.data.followUpQuestions.slice(0, 2);
    }
    finalMode = `llm-gemini (${chatGemini.model})`;
  }

  return {
    mode: finalMode,
    assistantReply,
    followUpQuestions: finalFollowUps,
    extractedUrl,
    routedContact: routedContact
      ? { name: routedContact.name, email: routedContact.email, officialSource: routedContact.officialSource }
      : null,
    structured: {
      platform,
      category: detected.category,
      aiCluster: detected.cluster,
      priority: detected.priority,
      title: refined.suggestedTitle,
      description: refined.refinedDescription,
      aiSummary: refined.aiSummary,
      isSensitive: detected.sensitive,
      escalationNeeded: detected.escalationNeeded,
      escalationReason: detected.escalationNeeded
        ? `${detected.priority}-priority incident (${detected.cluster}). Formal reporting & authorized escalation recommended.`
        : `Try official ${platform} self-help recovery steps first. Escalate formally if unresolved.`,
    },
    recommendedSolutions: solutions.map((s) => ({
      slug: s.slug,
      title: s.title,
      category: s.category,
      platform: s.platform,
      summary: s.summary,
      steps: s.steps,
      officialLinks: s.officialLinks,
      whenToFile: s.whenToFile,
    })),
  };
}

// AI clustering: sort all related problems (including custom user-defined categories!) into unified clusters
export async function runAIClustering({ persist = true } = {}) {
  const complaints = await Complaint.find({}, { _id: 1, complaintId: 1, category: 1, title: 1, description: 1, platform: 1, status: 1, isCustomCategory: 1, aiCluster: 1 }).lean();

  const clusterMap = new Map();
  const bulkOps = [];

  for (const c of complaints) {
    const result = classifyToUnifiedCluster(`${c.category} ${c.title} ${c.isCustomCategory ? c.description : ''}`);
    const clusterName = result.cluster;

    if (persist && c.aiCluster !== clusterName) {
      bulkOps.push({
        updateOne: {
          filter: { _id: c._id },
          update: { $set: { aiCluster: clusterName } },
        },
      });
    }

    if (!clusterMap.has(clusterName)) {
      clusterMap.set(clusterName, {
        cluster: clusterName,
        count: 0,
        resolvedCount: 0,
        customCategoriesMerged: new Set(),
        rawCategories: new Set(),
        platforms: new Set(),
        sampleIds: [],
      });
    }
    const bucket = clusterMap.get(clusterName);
    bucket.count += 1;
    if (c.status === 'Resolved' || c.status === 'Closed') bucket.resolvedCount += 1;
    bucket.rawCategories.add(c.category);
    if (c.isCustomCategory) bucket.customCategoriesMerged.add(c.category);
    bucket.platforms.add(c.platform);
    if (bucket.sampleIds.length < 4) bucket.sampleIds.push(c.complaintId);
  }

  if (persist && bulkOps.length > 0) {
    await Complaint.bulkWrite(bulkOps);
  }

  const clusters = Array.from(clusterMap.values())
    .sort((a, b) => b.count - a.count)
    .map((b) => ({
      cluster: b.cluster,
      count: b.count,
      resolvedCount: b.resolvedCount,
      resolutionRate: b.count > 0 ? Math.round((b.resolvedCount / b.count) * 100) : 0,
      rawCategories: Array.from(b.rawCategories).slice(0, 6),
      customCategoriesMerged: Array.from(b.customCategoriesMerged),
      platforms: Array.from(b.platforms).slice(0, 6),
      sampleIds: b.sampleIds,
    }));

  return { updatedCount: bulkOps.length, totalProcessed: complaints.length, clusters };
}
