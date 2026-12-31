import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from './db.js';
import { User } from '../models/User.js';
import { Complaint, toPlatformGroup } from '../models/Complaint.js';
import { Comment } from '../models/Comment.js';
import { EscalationHistory } from '../models/EscalationHistory.js';
import { SolutionArticle } from '../models/SolutionArticle.js';
import { SecurityAdvisory } from '../models/SecurityAdvisory.js';
import { AuditLog } from '../models/AuditLog.js';
import { PlatformConfig } from '../models/PlatformConfig.js';

const PLATFORM_CONFIGS = [
  {
    platform: 'Instagram',
    authorityName: 'Meta India Grievance Officer (Instagram)',
    grievanceEmail: 'grievance-instagram@platform-demo.local',
    supportUrl: 'https://help.instagram.com/',
    responseDeadlineHours: 72,
    escalationAuthority: 'National Cyber Grievance Review Desk (Authorized Channel)',
    notes: 'Account disable appeals require user handle and linked email confirmation.',
  },
  {
    platform: 'Facebook',
    authorityName: 'Meta India Grievance Officer (Facebook)',
    grievanceEmail: 'grievance-facebook@platform-demo.local',
    supportUrl: 'https://www.facebook.com/help/',
    responseDeadlineHours: 72,
    escalationAuthority: 'National Cyber Grievance Review Desk (Authorized Channel)',
    notes: 'Hacked account reports benefit from attached login alert screenshots.',
  },
  {
    platform: 'Telegram',
    authorityName: 'Telegram Abuse & Grievance Desk',
    grievanceEmail: 'abuse@telegram-demo.local',
    supportUrl: 'https://telegram.org/faq',
    responseDeadlineHours: 48,
    escalationAuthority: 'Cyber Financial Fraud Reporting Channel (Authorized)',
    notes: 'Financial scam groups should include invite links and transaction references.',
  },
  {
    platform: 'Google',
    authorityName: 'Google Grievance & Account Safety Team',
    grievanceEmail: 'grievance-google@platform-demo.local',
    supportUrl: 'https://support.google.com/accounts',
    responseDeadlineHours: 72,
    escalationAuthority: 'National Cyber Grievance Review Desk (Authorized Channel)',
    notes: 'Account takeover cases should note recovery phone/email changes.',
  },
  {
    platform: 'WhatsApp',
    authorityName: 'WhatsApp Grievance Officer',
    grievanceEmail: 'grievance-whatsapp@platform-demo.local',
    supportUrl: 'https://faq.whatsapp.com/',
    responseDeadlineHours: 72,
    escalationAuthority: 'National Cyber Grievance Review Desk (Authorized Channel)',
    notes: 'SIM-swap or hijacked account complaints require the affected mobile country code.',
  },
  {
    platform: 'Others',
    authorityName: 'General Digital Platform Grievance Desk',
    grievanceEmail: 'grievance-general@platform-demo.local',
    supportUrl: 'https://cybercrime.gov.in/',
    responseDeadlineHours: 96,
    escalationAuthority: 'National Cyber Grievance Review Desk (Authorized Channel)',
    notes: 'Covers banking portals, e-commerce sites, phishing domains, and smaller apps.',
  },
];

const SOLUTIONS = [
  {
    slug: 'instagram-account-disabled',
    title: 'How to Recover a Disabled Instagram Account',
    category: 'Social media restrictions',
    platform: 'Instagram',
    summary: 'Step-by-step instructions to appeal an accidental or sudden Instagram account suspension.',
    estimatedTime: '10–15 min',
    whyItHappens: [
      'Automated systems flagged unusual login locations or rapid follow/unfollow activity.',
      'Repeated policy strikes, copyright reports, or impersonation claims.',
      'Suspicious third-party apps connected to your account.',
    ],
    steps: [
      { title: 'Check the exact suspension notice', detail: 'Open the Instagram app and sign in. Read whether your account is temporarily suspended (appeal available) or permanently disabled.' },
      { title: 'Submit the official in-app appeal', detail: 'Tap "Request a Review" or "Disagree with decision" directly in the app. Avoid third-party "recovery services" that ask for passwords or fees.' },
      { title: 'Verify your identity', detail: 'Upload a clear verification selfie or code on paper if Meta asks for identity confirmation.' },
      { title: 'Secure your email and remove suspicious apps', detail: 'Change your linked email password and enable two-factor authentication using an authenticator app.' },
    ],
    officialLinks: [
      { label: 'Instagram Help Center — Disabled Accounts', url: 'https://help.instagram.com/366993040048856' },
      { label: 'Instagram Hacked Account Recovery', url: 'https://www.instagram.com/hacked/' },
    ],
    whenToFile: 'File a formal complaint if you submitted an appeal and received no meaningful response within 72 hours, or if you suspect a mistake without policy violation.',
    views: 1284,
  },
  {
    slug: 'hacked-social-media-account',
    title: 'Recovering a Hacked Social Media Account',
    category: 'Unauthorized account access',
    platform: 'All Platforms',
    summary: 'Immediate containment steps when someone takes over your Instagram, Facebook, or X account.',
    estimatedTime: '15–20 min',
    whyItHappens: [
      'Reused passwords exposed in a previous data breach.',
      'Entering credentials into a fake login or giveaway phishing page.',
      'Missing two-factor authentication (2FA) or sharing an OTP accidentally.',
    ],
    steps: [
      { title: 'Reset passwords from a trusted device', detail: 'First reset your primary email password, then trigger the platform official "Forgot password" or "My account was hacked" flow.' },
      { title: 'Revoke all active sessions', detail: 'Open Security Settings → Where You Are Logged In and sign out of unknown devices and locations immediately.' },
      { title: 'Turn on app-based 2FA', detail: 'Enable an authenticator app (TOTP) instead of SMS where available and save backup codes offline.' },
      { title: 'Alert your contacts', detail: 'Let close friends and family know your account was compromised so they do not click scam links or send money.' },
    ],
    officialLinks: [
      { label: 'Meta Hacked Account Recovery', url: 'https://www.facebook.com/hacked' },
      { label: 'Instagram Account Recovery', url: 'https://www.instagram.com/hacked/' },
    ],
    whenToFile: 'File a formal complaint immediately if the attacker changed your email/phone number, locked you out, or is impersonating you to request money.',
    views: 1092,
  },
  {
    slug: 'telegram-financial-scams',
    title: 'What to Do After a Telegram Financial or Task Scam',
    category: 'Online financial fraud',
    platform: 'Telegram',
    summary: 'Preserve evidence, protect your bank account, and report fraudulent investment or prepaid-task groups.',
    estimatedTime: '20 min',
    whyItHappens: [
      'Fraudsters promise quick returns for liking videos, rating hotels, or trading crypto.',
      'Victims are lured with small initial payouts before large deposits are locked.',
      'Cloned admin profiles mimic legitimate banks or trading platforms.',
    ],
    steps: [
      { title: 'Stop sending money immediately', detail: 'Do not pay "tax", "release fee", or "account unfreeze" charges. Scammers will never release deposited funds.' },
      { title: 'Save all evidence before the chat vanishes', detail: 'Screenshot chat history, Telegram usernames/IDs, group invite links, payment UTR/transaction IDs, and wallet addresses.' },
      { title: 'Notify your bank or payment app', detail: 'Call your bank fraud helpline immediately to report the transaction ID and request account protection if credentials were shared.' },
      { title: 'Report the channel inside Telegram', detail: 'Open the group/profile → More → Report → Scam or Fraud, and preserve the username.' },
    ],
    officialLinks: [
      { label: 'Telegram Safety & FAQ', url: 'https://telegram.org/faq#q-what-can-i-do-if-someone-is-scamming-me' },
      { label: 'Official Cybercrime Portal (India)', url: 'https://cybercrime.gov.in/' },
    ],
    whenToFile: 'File a formal complaint immediately whenever money was transferred, bank details were exposed, or you have proof of an active scam group.',
    views: 965,
  },
  {
    slug: 'whatsapp-account-hijacked',
    title: 'Regain Control of a Hacked WhatsApp Account',
    category: 'Account recovery',
    platform: 'WhatsApp',
    summary: 'Steps to kick out an attacker who registered your phone number or hijacked WhatsApp Web.',
    estimatedTime: '10 min',
    whyItHappens: [
      'Sharing the 6-digit SMS verification code with someone posing as a friend or support agent.',
      'Unnoticed linked WhatsApp Web session on a shared computer.',
      'SIM-swap or call-forwarding tricks targeting voice OTP delivery.',
    ],
    steps: [
      { title: 'Re-register your phone number', detail: 'Open WhatsApp and sign in with your number using a fresh 6-digit SMS code. This immediately logs out the attacker.' },
      { title: 'Check linked devices', detail: 'Go to Settings → Linked Devices and log out of any browser or desktop session you do not recognize.' },
      { title: 'Enable Two-Step Verification', detail: 'Set a 6-digit PIN under Settings → Account → Two-step verification so nobody can re-register your number.' },
      { title: 'If locked by an attacker PIN', detail: 'Wait 7 days to reset the PIN while logged out — the attacker cannot use your account once you enter the SMS code.' },
    ],
    officialLinks: [
      { label: 'WhatsApp — Stolen Accounts Guide', url: 'https://faq.whatsapp.com/1131652977717250' },
    ],
    whenToFile: 'File a formal complaint if money was solicited from your contacts, you suspect a SIM-swap, or you remain locked out.',
    views: 842,
  },
  {
    slug: 'phishing-links-and-fake-websites',
    title: 'Handling Phishing Links and Fraudulent Websites',
    category: 'Phishing and malicious links',
    platform: 'All Platforms',
    summary: 'How to safely verify suspicious URLs and recover if you accidentally clicked or entered information.',
    estimatedTime: '10 min',
    whyItHappens: [
      'Look-alike domains (e.g., extra hyphens, odd endings like .xyz or .top, or misspelled brands).',
      'Urgent scare messages claiming your KYC, parcel, or account will expire today.',
    ],
    steps: [
      { title: 'Do NOT revisit the link', detail: 'Close the page right away. Use our VirusTotal threat scanner to inspect the URL safely without opening it.' },
      { title: 'If you entered passwords', detail: 'Change the password on the real official website immediately and anywhere else you reused it.' },
      { title: 'If you entered card or banking info', detail: 'Freeze your card inside your banking app and alert your bank fraud team.' },
      { title: 'Scan your device if you downloaded a file', detail: 'Run an up-to-date antivirus scan and uninstall any unknown APK or browser extension.' },
    ],
    officialLinks: [
      { label: 'Google Safe Browsing — Report Phishing', url: 'https://safebrowsing.google.com/safebrowsing/report_phish/' },
    ],
    whenToFile: 'File a complaint if the link led to financial loss, malware installation, account compromise, or targets a wide community.',
    views: 751,
  },
  {
    slug: 'google-account-recovery',
    title: 'Recovering a Compromised Google / Gmail Account',
    category: 'Account recovery',
    platform: 'Google',
    summary: 'Official recovery procedure for Gmail, YouTube, and Google Drive lockouts or unauthorized logins.',
    estimatedTime: '15 min',
    whyItHappens: [
      'Compromised password or malware stealing active browser session cookies.',
      'Recovery phone/email modified by an unauthorized party.',
    ],
    steps: [
      { title: 'Use a familiar device and Wi-Fi', detail: 'Visit Google Account Recovery from a phone or laptop where you previously signed in — this boosts trust signals.' },
      { title: 'Review recent security activity', detail: 'Once back in, visit myaccount.google.com/security and revoke unfamiliar devices and third-party app permissions.' },
      { title: 'Check Gmail filters & forwarding', detail: 'Ensure the attacker did not add silent forwarding rules or delete security alerts.' },
      { title: 'Enable Passkeys or 2-Step Verification', detail: 'Protect your Google account with a passkey or Google Prompt.' },
    ],
    officialLinks: [
      { label: 'Google Account Recovery', url: 'https://accounts.google.com/signin/recovery' },
      { label: 'Google Security Checkup', url: 'https://myaccount.google.com/security-checkup' },
    ],
    whenToFile: 'File a formal complaint if recovery fails, YouTube/Drive content is hijacked, or linked financial services are affected.',
    views: 688,
  },
  {
    slug: 'identity-theft-protection',
    title: 'Responding to Online Identity Theft & Impersonation',
    category: 'Identity theft',
    platform: 'All Platforms',
    summary: 'What to do when fake profiles use your photos, name, or government ID details.',
    estimatedTime: '20 min',
    whyItHappens: [
      'Public profile photos copied to create clone accounts.',
      'ID document photos leaked via unsecured forms or fake job interviews.',
    ],
    steps: [
      { title: 'Document the impersonation profile', detail: 'Capture screenshots showing the profile URL/handle, bio, and any messages sent to friends.' },
      { title: 'Report as impersonation directly', detail: 'Use the platform official impersonation form with your screenshot and ID proof (masked where optional).' },
      { title: 'Warn friends and colleagues', detail: 'Publish a short notice telling contacts not to accept follow requests or send money to the fake profile.' },
      { title: 'Monitor credit & phone accounts', detail: 'If official ID numbers were exposed, place alerts with your bank and check for unfamiliar accounts.' },
    ],
    officialLinks: [
      { label: 'Meta Impersonation Reporting', url: 'https://help.instagram.com/446663175382270' },
    ],
    whenToFile: 'File a formal complaint if the impersonator refuses to stop, solicits money, shares explicit/defamatory content, or misuses official IDs.',
    views: 534,
  },
  {
    slug: 'unauthorized-bank-upi-access',
    title: 'Unauthorized Account Access & Device Security Checklist',
    category: 'Unauthorized account access',
    platform: 'Others',
    summary: 'Fast triage checklist when you see unknown logins, OTP messages, or unexpected password resets.',
    estimatedTime: '15 min',
    whyItHappens: [
      'Credential stuffing from breached websites.',
      'Remote-access apps installed after a fake customer-care call.',
      'Infected APKs or cracked software on mobile/desktop.',
    ],
    steps: [
      { title: 'Disconnect suspicious remote-access apps', detail: 'Uninstall AnyDesk, TeamViewer, or QuickSupport if a stranger asked you to install them.' },
      { title: 'Reset email password first', detail: 'Your email controls password resets for every other app. Lock it down with a unique password and 2FA.' },
      { title: 'Check active sessions across key platforms', detail: 'Audit Google, Meta, WhatsApp, and banking apps for unrecognized devices.' },
      { title: 'Rotate reused passwords', detail: 'Use a password manager so each service has a unique 14+ character password.' },
    ],
    officialLinks: [
      { label: 'Have I Been Pwned (Check email breaches)', url: 'https://haveibeenpwned.com/' },
    ],
    whenToFile: 'File a complaint immediately if unknown logins resulted in data theft, unauthorized transactions, or persistent lockouts.',
    views: 491,
  },
];

const ADVISORIES = [
  {
    title: 'Wave of Fake "Instagram Copyright Notice" Phishing Links',
    severity: 'Critical',
    platform: 'Instagram',
    summary: 'Attackers are sending direct messages claiming your account violated copyright and will be deleted within 24 hours unless you verify via a look-alike domain.',
    tips: [
      'Instagram never sends urgent account deletion threats via random DMs.',
      'Always check Account Status inside the official Instagram app.',
      'Scan suspicious URLs in HandoffSec before taking any action.',
    ],
    daysAgo: 1,
  },
  {
    title: 'Surge in Telegram "Prepaid Task" & Crypto Investment Groups',
    severity: 'High',
    platform: 'Telegram',
    summary: 'Reports of fake work-from-home rating tasks promising daily commissions have increased 28% this week across multiple regions.',
    tips: [
      'Never pay upfront money to unlock earnings or salaries.',
      'Preserve group invite links and payment references if affected.',
    ],
    daysAgo: 3,
  },
  {
    title: 'WhatsApp 6-Digit OTP Hijacking Alert',
    severity: 'High',
    platform: 'WhatsApp',
    summary: 'Scammers pose as friends or delivery agents asking you to forward a "mistakenly sent" 6-digit SMS code to take over your WhatsApp.',
    tips: [
      'Never share your WhatsApp registration code with anyone.',
      'Enable Two-Step Verification PIN immediately.',
    ],
    daysAgo: 5,
  },
  {
    title: 'Google Account Session Cookie Theft via Malicious Extensions',
    severity: 'Medium',
    platform: 'Google',
    summary: 'Unverified browser extensions promising PDF or video tools have been observed hijacking active Gmail sessions without triggering password prompts.',
    tips: [
      'Remove browser extensions you no longer trust or recognize.',
      'Review active sessions in Google Account Security monthly.',
    ],
    daysAgo: 8,
  },
];

function daysAgo(n, extraHours = 0) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(d.getHours() - extraHours);
  return d;
}

// Curated rich complaints (CMP001 .. CMP036)
const CURATED_COMPLAINTS = [
  {
    complaintId: 'CMP001',
    platform: 'Instagram',
    category: 'Account disabled',
    title: 'Instagram business account suddenly disabled without notice',
    description: 'My Instagram account @kerala.crafts was suddenly disabled yesterday morning without any prior warning or policy violation email. I tried the in-app appeal form once and received no confirmation.',
    aiSummary: 'Citizen reports sudden Instagram suspension with no prior strike notice. Self-help appeal attempted; awaiting platform review under 72h grievance window.',
    priority: 'Medium',
    status: 'Pending',
    escalationStage: 'Awaiting Platform Response',
    selfHelpTried: true,
    daysAgo: 1,
    hasEscalation: true,
    comments: [
      { role: 'system', name: 'HandoffSec AI Engine', msg: 'Categorized as Account disabled (Instagram). Recommended self-help recovery guide before escalation.', visibility: 'public' },
      { role: 'admin', name: 'Priya Nair (Admin)', msg: 'Verified submitted appeal reference. Monitoring Meta grievance response deadline.', visibility: 'internal' },
    ],
  },
  {
    complaintId: 'CMP002',
    platform: 'Telegram',
    category: 'Financial scam',
    title: 'Telegram prepaid task scam group stole ₹48,000',
    description: 'Added to a Telegram group promising daily income for reviewing hotels. After two small payouts they locked my account and asked for ₹48,000 via a suspicious link https://task-bonus-pay.xyz/claim.',
    aiSummary: 'High-severity financial fraud involving a Telegram prepaid-task syndicate and a flagged phishing payout URL. Immediate bank alert & authorized cybercrime escalation advised.',
    priority: 'Critical',
    status: 'Under review',
    escalationStage: 'Government Authority Escalation',
    submittedUrl: 'https://task-bonus-pay.xyz/claim',
    virusTotalReport: {
      target: 'https://task-bonus-pay.xyz/claim',
      type: 'url',
      malicious: 9,
      suspicious: 4,
      harmless: 51,
      undetected: 28,
      totalEngines: 92,
      threatStatus: 'Malicious',
      scanStatus: 'Completed',
      mode: 'simulated',
      vendors: [
        { name: 'Google Safe Browsing', result: 'phishing', category: 'malicious' },
        { name: 'Kaspersky', result: 'malicious', category: 'malicious' },
        { name: 'ESET', result: 'phishing', category: 'malicious' },
        { name: 'BitDefender', result: 'suspicious', category: 'suspicious' },
        { name: 'Avast', result: 'clean', category: 'harmless' },
      ],
      scannedAt: daysAgo(2),
    },
    flaggedThreat: true,
    daysAgo: 2,
    hasEscalation: true,
    comments: [
      { role: 'admin', name: 'Priya Nair (Admin)', msg: 'VirusTotal flagged submitted URL (9 vendors malicious). Escalated to financial fraud review queue.', visibility: 'public' },
      { role: 'admin', name: 'Priya Nair (Admin)', msg: 'Cross-referenced with 4 similar Telegram task scam reports this week.', visibility: 'internal' },
    ],
  },
  {
    complaintId: 'CMP003',
    platform: 'WhatsApp',
    category: 'Account hacked',
    title: 'WhatsApp hijacked via fake courier OTP call',
    description: 'A caller pretending to be a parcel agent asked for a 6-digit code. Within minutes my WhatsApp logged out and messaged 15 contacts asking for emergency transfers.',
    aiSummary: 'OTP-based WhatsApp account takeover with active impersonation targeting contacts. User guided through re-registration and 2FA PIN lock; issue resolved.',
    priority: 'High',
    status: 'Resolved',
    escalationStage: 'Resolution',
    selfHelpTried: true,
    daysAgo: 3,
    hasEscalation: true,
    platformResponse: 'Account session reset confirmed by user after re-registration and two-step verification setup.',
    comments: [
      { role: 'user', name: 'Arjun Menon', msg: 'Thank you, I followed the recovery guide, re-registered my SIM, and enabled the 6-digit PIN.', visibility: 'public' },
      { role: 'admin', name: 'Priya Nair (Admin)', msg: 'Confirmed account regained and contacts notified. Marked Resolved.', visibility: 'public' },
    ],
  },
  {
    complaintId: 'CMP004',
    platform: 'Google',
    category: 'Unauthorized account access',
    title: 'Unknown login to Gmail from overseas IP and password changed',
    description: 'Received two Google security alerts from an unfamiliar city. My recovery phone was changed before I could react.',
    aiSummary: 'Unauthorized Google account access with recovery phone tampering. Urgent platform account recovery escalation recommended.',
    priority: 'High',
    status: 'Awaiting platform',
    escalationStage: 'Awaiting Platform Response',
    daysAgo: 2,
    hasEscalation: true,
  },
  {
    complaintId: 'CMP005',
    platform: 'Instagram',
    category: 'Phishing links',
    title: 'Fake Instagram verified badge DM phishing page',
    description: 'Received a DM claiming my profile qualified for blue tick verification at http://meta-badge-verify.top/login.',
    aiSummary: 'Active brand-impersonation phishing campaign targeting Instagram users via fake badge links.',
    priority: 'High',
    status: 'Under review',
    escalationStage: 'Sent to Platform Grievance Authority',
    submittedUrl: 'http://meta-badge-verify.top/login',
    virusTotalReport: {
      target: 'http://meta-badge-verify.top/login',
      type: 'url',
      malicious: 8,
      suspicious: 3,
      harmless: 52,
      undetected: 29,
      totalEngines: 92,
      threatStatus: 'Potentially malicious',
      scanStatus: 'Completed',
      mode: 'simulated',
      vendors: [
        { name: 'Google Safe Browsing', result: 'phishing', category: 'malicious' },
        { name: 'Fortinet', result: 'phishing', category: 'malicious' },
        { name: 'PhishTank', result: 'phishing', category: 'malicious' },
        { name: 'Norton', result: 'clean', category: 'harmless' },
      ],
      scannedAt: daysAgo(1),
    },
    flaggedThreat: true,
    daysAgo: 1,
    hasEscalation: true,
  },
  {
    complaintId: 'CMP006',
    platform: 'Facebook',
    category: 'Account hacked',
    title: 'Facebook page admin access removed after fake ad alert',
    description: 'Clicked a fake Meta policy notice email and lost admin access to our community page with 22,000 followers.',
    aiSummary: 'Business/community page takeover via credential phishing. Needs Meta Business grievance escalation.',
    priority: 'High',
    status: 'Escalated',
    escalationStage: 'Government Authority Escalation',
    daysAgo: 5,
    hasEscalation: true,
  },
  {
    complaintId: 'CMP007',
    platform: 'Telegram',
    category: 'Financial scam',
    title: 'Crypto doubling channel refusing withdrawals',
    description: 'A Telegram channel impersonating a licensed broker requested ₹15,000 USDT equivalent and blocked me when I asked to withdraw.',
    aiSummary: 'Telegram cryptocurrency impersonation fraud with financial loss.',
    priority: 'Critical',
    status: 'Pending',
    escalationStage: 'Complaint Submitted',
    daysAgo: 0,
  },
  {
    complaintId: 'CMP008',
    platform: 'WhatsApp',
    category: 'Phishing links',
    title: 'Malicious APK sent as fake wedding invitation on WhatsApp',
    description: 'Received an unknown file claiming to be a wedding card from a relative. Phone started sending spam links after tap.',
    aiSummary: 'Likely Android malware/APK distribution via compromised WhatsApp contact.',
    priority: 'Critical',
    status: 'Under review',
    escalationStage: 'Sent to Platform Grievance Authority',
    submittedUrl: 'http://wedding-card-apk.click/invite.apk',
    virusTotalReport: {
      target: 'http://wedding-card-apk.click/invite.apk',
      type: 'url',
      malicious: 12,
      suspicious: 5,
      harmless: 44,
      undetected: 31,
      totalEngines: 92,
      threatStatus: 'Malicious',
      scanStatus: 'Completed',
      mode: 'simulated',
      vendors: [
        { name: 'Kaspersky', result: 'malware', category: 'malicious' },
        { name: 'ESET', result: 'trojan', category: 'malicious' },
        { name: 'Microsoft Defender', result: 'malicious', category: 'malicious' },
        { name: 'BitDefender', result: 'malware', category: 'malicious' },
      ],
      scannedAt: daysAgo(4),
    },
    flaggedThreat: true,
    daysAgo: 4,
    hasEscalation: true,
  },
  {
    complaintId: 'CMP009',
    platform: 'Google',
    category: 'Account disabled',
    title: 'Google Drive & Gmail suspended due to false spam flag',
    description: 'My personal Gmail used for college admissions was disabled unexpectedly after sending an assignment to 40 classmates.',
    aiSummary: 'Automated anti-spam suspension on Google account. Standard appeal recommended.',
    priority: 'Medium',
    status: 'Resolved',
    escalationStage: 'Resolution',
    daysAgo: 6,
    platformResponse: 'Account reinstated after Google automated review confirmed non-abusive academic use.',
  },
  {
    complaintId: 'CMP010',
    platform: 'Instagram',
    category: 'Identity theft',
    title: 'Fake impersonation profile using my photos and requesting money',
    description: 'Someone created a clone account with my exact name and photos and is messaging my followers for UPI transfers.',
    aiSummary: 'Active impersonation and fraud attempt on Instagram. High priority takedown requested.',
    priority: 'High',
    status: 'Awaiting platform',
    escalationStage: 'Awaiting Platform Response',
    daysAgo: 3,
    hasEscalation: true,
  },
  {
    complaintId: 'CMP011',
    platform: 'Others',
    category: 'Phishing links',
    title: 'Fake electricity bill SMS linking to card harvesting page',
    description: 'Received SMS threatening power cut tonight unless I update bill via http://power-kyc-update.xyz/pay.',
    aiSummary: 'SMS phishing (smishing) targeting utility customers with fake payment domain.',
    priority: 'High',
    status: 'Pending',
    escalationStage: 'Sent to Platform Grievance Authority',
    submittedUrl: 'http://power-kyc-update.xyz/pay',
    virusTotalReport: {
      target: 'http://power-kyc-update.xyz/pay',
      type: 'url',
      malicious: 7,
      suspicious: 4,
      harmless: 54,
      undetected: 27,
      totalEngines: 92,
      threatStatus: 'Potentially malicious',
      scanStatus: 'Completed',
      mode: 'simulated',
      vendors: [
        { name: 'Google Safe Browsing', result: 'phishing', category: 'malicious' },
        { name: 'Netcraft', result: 'phishing', category: 'malicious' },
        { name: 'Sophos', result: 'suspicious', category: 'suspicious' },
      ],
      scannedAt: daysAgo(2),
    },
    flaggedThreat: true,
    daysAgo: 2,
  },
  {
    complaintId: 'CMP012',
    platform: 'Instagram',
    category: 'Account disabled',
    title: 'Creator account disabled after mass spam reporting',
    description: 'Our educational reels page was disabled after coordinated false reports from rival accounts.',
    aiSummary: 'Coordinated reporting suspension affecting creator account. Escalation review pending.',
    priority: 'Medium',
    status: 'Resolved',
    escalationStage: 'Resolution',
    daysAgo: 9,
  },
];

// Target EXACT platform counts matching Section 3 Module A.B of the MVP plan:
// Meta (Instagram/Facebook): 450
// Telegram: 320
// Google: 210
// WhatsApp: 180
// Others: 90
// Total = 1250
const TARGET_COUNTS = {
  'Meta (Instagram/Facebook)': 450,
  Telegram: 320,
  Google: 210,
  WhatsApp: 180,
  Others: 90,
};

const CATEGORY_POOL = {
  'Meta (Instagram/Facebook)': [
    { category: 'Account disabled', weight: 42, titles: ['Instagram account suddenly disabled', 'Facebook profile restricted unfairly', 'Creator page disabled without warning'] },
    { category: 'Account hacked', weight: 28, titles: ['Social media account hacked via link', 'Instagram handle hijacked and renamed', 'Facebook page admin taken over'] },
    { category: 'Unauthorized account access', weight: 14, titles: ['Unknown login alerts on Instagram', 'Suspicious session from another state'] },
    { category: 'Identity theft', weight: 9, titles: ['Clone Instagram account asking for money', 'Fake Facebook profile using personal photos'] },
    { category: 'Phishing links', weight: 7, titles: ['Fake Meta copyright violation DM', 'Verified badge phishing link received'] },
  ],
  Telegram: [
    { category: 'Financial scam', weight: 48, titles: ['Telegram prepaid task scam loss', 'Fake crypto trading signals group', 'Part-time job deposit fraud on Telegram'] },
    { category: 'Phishing links', weight: 22, titles: ['Malicious airdrop link shared in group', 'Fake Telegram Web login link'] },
    { category: 'Account hacked', weight: 14, titles: ['Telegram account logged in from unknown device', 'Hijacked handle used to spam contacts'] },
    { category: 'Identity theft', weight: 10, titles: ['Impersonation channel using brand logo', 'Fake admin account DMing members'] },
    { category: 'Unauthorized account access', weight: 6, titles: ['Unusual OTP messages for Telegram'] },
  ],
  Google: [
    { category: 'Unauthorized account access', weight: 32, titles: ['Unknown Gmail sign-in alert', 'Third-party app accessing Google Drive'] },
    { category: 'Account disabled', weight: 28, titles: ['Gmail account disabled suddenly', 'YouTube channel suspended by mistake'] },
    { category: 'Account hacked', weight: 20, titles: ['Google password & recovery changed', 'YouTube account hijacked for spam stream'] },
    { category: 'Phishing links', weight: 14, titles: ['Fake Google storage full warning email', 'Look-alike Google Docs login page'] },
    { category: 'Identity theft', weight: 6, titles: ['Fake Gmail impersonating colleague'] },
  ],
  WhatsApp: [
    { category: 'Account hacked', weight: 36, titles: ['WhatsApp taken over via SMS code', 'Unknown WhatsApp Web session active'] },
    { category: 'Phishing links', weight: 24, titles: ['Suspicious APK file sent on WhatsApp', 'Fake bank KYC link in family group'] },
    { category: 'Financial scam', weight: 20, titles: ['Scammer posing as boss asked for gift cards', 'Fake loan offer on WhatsApp Business'] },
    { category: 'Account disabled', weight: 12, titles: ['WhatsApp number banned unexpectedly'] },
    { category: 'Identity theft', weight: 8, titles: ['Scammer using my profile photo on new number'] },
  ],
  Others: [
    { category: 'Phishing links', weight: 40, titles: ['Fake courier tracking website link', 'Fraudulent utility bill payment URL'] },
    { category: 'Financial scam', weight: 30, titles: ['Fake e-commerce checkout site', 'Online classifieds advance payment fraud'] },
    { category: 'Unauthorized account access', weight: 18, titles: ['Unknown login attempt on banking portal'] },
    { category: 'Identity theft', weight: 12, titles: ['Personal ID reused on unknown website'] },
  ],
};

function pickWeighted(items, rand) {
  const total = items.reduce((s, i) => s + i.weight, 0);
  let r = rand() * total;
  for (const item of items) {
    r -= item.weight;
    if (r <= 0) return item;
  }
  return items[items.length - 1];
}

// Deterministic pseudo-random generator for consistent demo dashboards
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export async function runSeed({ force = false } = {}) {
  const existingComplaints = await Complaint.countDocuments();
  if (existingComplaints > 0 && !force) {
    console.log(`[Seed] Database already has ${existingComplaints} complaints. Skipping seed.`);
    return;
  }

  console.log('[Seed] Seeding HandoffSec database...');

  if (force) {
    await Promise.all([
      Comment.deleteMany({}),
      EscalationHistory.deleteMany({}),
      Complaint.deleteMany({}),
      SolutionArticle.deleteMany({}),
      SecurityAdvisory.deleteMany({}),
      AuditLog.deleteMany({}),
      PlatformConfig.deleteMany({}),
      User.deleteMany({}),
    ]);
  }

  // Users
  const adminUser = await User.findOneAndUpdate(
    { email: 'admin@handoffsec.demo' },
    { name: 'Priya Nair', email: 'admin@handoffsec.demo', password: 'Admin@123', role: 'admin', organization: 'HandoffSec Cyber Grievance Desk' },
    { upsert: true, new: true }
  );
  // Ensure password hash is properly set (findOneAndUpdate skips pre-save hook!)
  adminUser.password = 'Admin@123';
  await adminUser.save();

  const citizenUser = await User.findOneAndUpdate(
    { email: 'citizen@handoffsec.demo' },
    { name: 'Arjun Menon', email: 'citizen@handoffsec.demo', password: 'Citizen@123', role: 'user', phone: '+91 98470 00123' },
    { upsert: true, new: true }
  );
  citizenUser.password = 'Citizen@123';
  await citizenUser.save();

  const citizen2 = await User.create({
    name: 'Meera Krishnan',
    email: 'meera@handoffsec.demo',
    password: 'Citizen@123',
    role: 'user',
  });

  // Platform configs
  await PlatformConfig.insertMany(PLATFORM_CONFIGS);

  // Solutions
  await SolutionArticle.insertMany(SOLUTIONS);

  // Advisories
  await SecurityAdvisory.insertMany(
    ADVISORIES.map((a) => ({
      title: a.title,
      severity: a.severity,
      platform: a.platform,
      summary: a.summary,
      tips: a.tips,
      publishedAt: daysAgo(a.daysAgo),
    }))
  );

  // Seed curated complaints
  const countsByGroup = {
    'Meta (Instagram/Facebook)': 0,
    Telegram: 0,
    Google: 0,
    WhatsApp: 0,
    Others: 0,
  };

  const configMap = Object.fromEntries(PLATFORM_CONFIGS.map((c) => [c.platform, c]));

  for (const item of CURATED_COMPLAINTS) {
    const group = toPlatformGroup(item.platform);
    countsByGroup[group] += 1;
    const createdAt = daysAgo(item.daysAgo, Math.floor(Math.random() * 6));
    const cfg = configMap[item.platform] || configMap.Others;
    const deadlineAt = new Date(createdAt.getTime() + cfg.responseDeadlineHours * 3600 * 1000);
    const owner = ['CMP001', 'CMP002', 'CMP003', 'CMP005'].includes(item.complaintId) ? citizenUser : citizen2;

    const doc = await Complaint.create({
      complaintId: item.complaintId,
      userId: owner._id,
      platform: item.platform,
      platformGroup: group,
      category: item.category,
      title: item.title,
      description: item.description,
      aiSummary: item.aiSummary,
      priority: item.priority,
      status: item.status,
      escalationStage: item.escalationStage,
      submittedUrl: item.submittedUrl || '',
      virusTotalReport: item.virusTotalReport || null,
      flaggedThreat: Boolean(item.flaggedThreat),
      authorizationConfirmed: true,
      authorizedAt: createdAt,
      platformAuthority: cfg.authorityName,
      responseDeadlineAt: deadlineAt,
      platformResponse: item.platformResponse || '',
      selfHelpTried: Boolean(item.selfHelpTried),
      aiRecommendedEscalation: true,
      isHistoricalDemo: false,
      createdAt,
      updatedAt: createdAt,
    });

    if (item.hasEscalation) {
      await EscalationHistory.create({
        complaintId: doc._id,
        authority: cfg.authorityName,
        authorityType: 'platform',
        method: 'Email (Authorized Grievance Channel)',
        channel: cfg.grievanceEmail,
        status: item.status === 'Resolved' ? 'Response Received' : 'Awaiting Response',
        proofRef: `MSG-DEMO-${item.complaintId}-PLT`,
        deliveryMode: 'simulated-smtp',
        authorizedBy: owner.name,
        notes: 'Initial grievance dispatch proof logged. Note: email dispatch does not confirm official registration.',
        deadlineAt,
        sentAt: new Date(createdAt.getTime() + 10 * 60 * 1000),
        responseAt: item.status === 'Resolved' ? new Date(createdAt.getTime() + 30 * 3600 * 1000) : null,
      });

      if (item.escalationStage === 'Government Authority Escalation') {
        await EscalationHistory.create({
          complaintId: doc._id,
          authority: cfg.escalationAuthority,
          authorityType: 'government',
          method: 'Authorized Escalation Review Queue',
          channel: 'cybercrime-escalation@handoffsec.demo',
          status: 'Escalation Review',
          proofRef: `ESC-DEMO-${item.complaintId}-GOV`,
          deliveryMode: 'simulated-smtp',
          authorizedBy: adminUser.name,
          notes: 'Escalated for human authority review due to severity/threat flags.',
          sentAt: new Date(createdAt.getTime() + 24 * 3600 * 1000),
        });
      }
    }

    if (item.comments) {
      for (const c of item.comments) {
        await Comment.create({
          complaintId: doc._id,
          authorId: c.role === 'user' ? owner._id : adminUser._id,
          authorName: c.name,
          authorRole: c.role,
          message: c.msg,
          visibility: c.visibility,
          createdAt: new Date(createdAt.getTime() + 3600 * 1000),
        });
      }
    }
  }

  // Generate remaining anonymized historical complaints to match exact prototype demo numbers
  const rand = mulberry32(20261231);
  let seq = CURATED_COMPLAINTS.length + 1;
  const bulk = [];

  for (const [group, target] of Object.entries(TARGET_COUNTS)) {
    const remaining = target - countsByGroup[group];
    const pool = CATEGORY_POOL[group];
    for (let i = 0; i < remaining; i++) {
      const pick = pickWeighted(pool, rand);
      const title = pick.titles[Math.floor(rand() * pick.titles.length)];
      let platform = group;
      if (group === 'Meta (Instagram/Facebook)') {
        platform = rand() < 0.72 ? 'Instagram' : 'Facebook';
      }

      // Bias recent 7 days slightly higher so WoW trending % changes look authentic
      const dayBucket = rand() < 0.48 ? Math.floor(rand() * 7) : rand() < 0.78 ? 7 + Math.floor(rand() * 7) : 14 + Math.floor(rand() * 16);
      const createdAt = daysAgo(dayBucket, Math.floor(rand() * 23));

      const statusRoll = rand();
      let status = 'Resolved';
      let escalationStage = 'Resolution';
      if (statusRoll < 0.24) {
        status = 'Pending';
        escalationStage = 'Complaint Submitted';
      } else if (statusRoll < 0.38) {
        status = 'Under review';
        escalationStage = 'Sent to Platform Grievance Authority';
      } else if (statusRoll < 0.49) {
        status = 'Awaiting platform';
        escalationStage = 'Awaiting Platform Response';
      } else if (statusRoll < 0.56) {
        status = 'Escalated';
        escalationStage = 'Government Authority Escalation';
      } else if (statusRoll > 0.94) {
        status = 'Closed';
        escalationStage = 'Resolution';
      }

      let priority = 'Medium';
      if (pick.category === 'Financial scam') priority = rand() < 0.55 ? 'Critical' : 'High';
      else if (pick.category === 'Phishing links' || pick.category === 'Account hacked') priority = rand() < 0.2 ? 'Critical' : rand() < 0.65 ? 'High' : 'Medium';
      else if (pick.category === 'Identity theft') priority = rand() < 0.5 ? 'High' : 'Medium';
      else priority = rand() < 0.12 ? 'High' : rand() < 0.72 ? 'Medium' : 'Low';

      const cfg = configMap[platform] || configMap.Others;
      const flaggedThreat = pick.category === 'Phishing links' && rand() < 0.22;

      bulk.push({
        complaintId: `CMP${String(seq++).padStart(3, '0')}`,
        userId: citizen2._id,
        platform,
        platformGroup: group,
        category: pick.category,
        title,
        description: `Anonymized historical grievance report regarding ${pick.category.toLowerCase()} on ${platform}. Submitted through the guided intake workflow.`,
        aiSummary: `AI-classified ${pick.category.toLowerCase()} issue on ${platform}. Priority assigned: ${priority}.`,
        priority,
        status,
        escalationStage,
        flaggedThreat,
        authorizationConfirmed: true,
        authorizedAt: createdAt,
        platformAuthority: cfg.authorityName,
        responseDeadlineAt: new Date(createdAt.getTime() + cfg.responseDeadlineHours * 3600 * 1000),
        selfHelpTried: rand() < 0.6,
        aiRecommendedEscalation: priority !== 'Low',
        isHistoricalDemo: true,
        createdAt,
        updatedAt: createdAt,
      });
    }
  }

  await Complaint.insertMany(bulk);

  // Sample Audit Logs
  await AuditLog.insertMany([
    {
      actorId: adminUser._id,
      actorName: adminUser.name,
      actorRole: 'admin',
      action: 'THREAT_FLAGGED',
      targetType: 'Complaint',
      targetId: 'CMP002',
      details: 'Flagged malicious URL from VirusTotal report (9 vendor detections).',
      createdAt: daysAgo(2),
    },
    {
      actorId: adminUser._id,
      actorName: adminUser.name,
      actorRole: 'admin',
      action: 'ESCALATION_INITIATED',
      targetType: 'Complaint',
      targetId: 'CMP006',
      details: 'Authorized escalation review queued for Facebook community page takeover.',
      createdAt: daysAgo(4),
    },
    {
      actorId: adminUser._id,
      actorName: adminUser.name,
      actorRole: 'admin',
      action: 'STATUS_UPDATED',
      targetType: 'Complaint',
      targetId: 'CMP003',
      details: 'Marked complaint CMP003 as Resolved after user confirmed WhatsApp recovery.',
      createdAt: daysAgo(3),
    },
  ]);

  console.log(`[Seed] Done! Users: 3, Complaints: ${CURATED_COMPLAINTS.length + bulk.length}, Solutions: ${SOLUTIONS.length}, Advisories: ${ADVISORIES.length}`);
}

// Allow running directly via `npm run seed`
const isDirectRun = process.argv[1]?.endsWith('seed.js');
if (isDirectRun) {
  connectDB()
    .then(() => runSeed({ force: process.argv.includes('--force') }))
    .then(() => mongoose.disconnect())
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[Seed] Error:', err);
      process.exit(1);
    });
}
