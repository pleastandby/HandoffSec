import { SupportDirectory } from '../models/SupportDirectory.js';
import { SolutionArticle } from '../models/SolutionArticle.js';
import { User } from '../models/User.js';
import { Complaint, toPlatformGroup } from '../models/Complaint.js';
import { Comment } from '../models/Comment.js';
import { GOVERNMENT_DIRECTORY, COMPANY_DIRECTORY } from './directoryData.js';
import { runAIClustering } from '../services/aiService.js';

const EXTRA_SOLUTIONS = [
  {
    slug: 'fraud-calls-and-vishing-protection',
    title: 'How to Handle Fraud Calls, Fake Police / KYC & Vishing Scams',
    category: 'Fraud calls & vishing',
    platform: 'Phone / Call / SMS',
    summary: 'Spot and report fake bank, telecom, customs, or "digital arrest" scam calls immediately.',
    estimatedTime: '5–10 min',
    whyItHappens: [
      'Scammers spoof official caller IDs pretending to be CBI, police, bank fraud teams, or courier services.',
      'Urgent threats of SIM block, arrest warrant, or parcel seizure push victims to transfer money or share OTPs.',
    ],
    steps: [
      { title: 'Hang up immediately — real police never "digitally arrest" over video call', detail: 'No government agency, bank, or court demands UPI transfers, gift cards, or screen-sharing over a phone call.' },
      { title: 'Never share OTP, CVV, or install AnyDesk/TeamViewer', detail: 'If you installed a remote-access app, turn off mobile data/Wi-Fi and uninstall it immediately.' },
      { title: 'If money was sent, call 1930 right away', detail: 'Dial the National Cyber Helpline 1930 within the "golden hour" and file at cybercrime.gov.in with the UTR/transaction ID.' },
      { title: 'Report the fraudulent number on Chakshu / Sanchar Saathi', detail: 'Log the caller number and call timestamp so telecom authorities can flag and disconnect scam lines.' },
    ],
    officialLinks: [
      { label: 'National Cyber Crime Reporting Portal (India)', url: 'https://cybercrime.gov.in/' },
      { label: 'Sanchar Saathi — Report Fraud Calls', url: 'https://sancharsaathi.gov.in/sfc/' },
    ],
    whenToFile: 'File immediately if you lost money, shared banking credentials/OTP, or received impersonation/extortion threats.',
    views: 1120,
  },
  {
    slug: 'sexual-harassment-and-cyberstalking',
    title: 'Support & Reporting Guide for Online Sexual Harassment or Blackmail',
    category: 'Sexual harassment & cyberstalking',
    platform: 'All Platforms',
    summary: 'Confidential, step-by-step guidance to preserve evidence, protect yourself, and report online abuse or sextortion.',
    estimatedTime: '10 min',
    whyItHappens: [
      'Abusive accounts send unwanted explicit messages, morphed images, or blackmail threats via DMs.',
      'Harassers create fake profiles or repeatedly contact victims across multiple platforms.',
    ],
    steps: [
      { title: 'Stop replying and never pay blackmail demands', detail: 'Block/restrict the sender on the platform without tipping them off before saving evidence.' },
      { title: 'Capture private evidence safely', detail: 'Save screenshots showing the username, profile URL, full messages, timestamps, and phone numbers. Do NOT post them publicly.' },
      { title: 'Lock down privacy settings', detail: 'Set accounts to Private, disable unknown message requests, and review tagged-photo permissions.' },
      { title: 'Report via confidential official channels', detail: 'Use NCRP (cybercrime.gov.in — allows anonymous reporting for women & children crimes) or Kerala Cyber Crime Police Nodal Officer.' },
    ],
    officialLinks: [
      { label: 'National Cyber Crime Portal (Report Women/Child Crime)', url: 'https://cybercrime.gov.in/' },
      { label: 'StopNCII (Stop Non-Consensual Intimate Images)', url: 'https://stopncii.org/' },
    ],
    whenToFile: 'File immediately — online sexual harassment, morphed imagery, stalking, and sextortion are serious offences eligible for confidential authority escalation.',
    views: 874,
  },
  {
    slug: 'malware-and-device-compromise',
    title: 'Recovering from Malware, Suspicious APKs & Remote-Access Attacks',
    category: 'Malware & device compromise',
    platform: 'All Platforms',
    summary: 'Contain infected phones or laptops safely using Cyber Swachhta Kendra & CERT-In hygiene steps.',
    estimatedTime: '20 min',
    whyItHappens: [
      'Installing unknown APK files sent as wedding invites, traffic challans, or bill updates.',
      'Opening infected attachments or downloading cracked software.',
    ],
    steps: [
      { title: 'Disconnect from the internet immediately', detail: 'Turn on Airplane Mode or disconnect Wi-Fi to stop malware from spreading or exfiltrating OTPs.' },
      { title: 'Remove unknown apps & revoke accessibility permissions', detail: 'Check Settings → Apps and uninstall anything installed around the time the issue began.' },
      { title: 'Run free botnet & malware tools from Cyber Swachhta Kendra', detail: 'Scan using CSK / trusted antivirus before signing back into banking apps.' },
      { title: 'Change passwords from a DIFFERENT clean device', detail: 'Reset email and bank passwords and inform your bank if SMS forwarding occurred.' },
    ],
    officialLinks: [
      { label: 'Cyber Swachhta Kendra (CERT-In)', url: 'https://www.csk.gov.in/' },
      { label: 'CERT-In Official Portal', url: 'https://www.cert-in.org.in/' },
    ],
    whenToFile: 'File a complaint or report technical incidents to CERT-In if unauthorized banking access, ransomware, or widespread malicious APKs are involved.',
    views: 640,
  },
];

const RESOLVED_GUIDES = {
  CMP003: {
    summary: 'Successfully recovered hijacked WhatsApp account and locked out the attacker using SIM re-registration and 2FA PIN.',
    officialLink: 'https://faq.whatsapp.com/1131652977717250',
    helpfulCount: 34,
    steps: [
      { title: 'Re-register phone number via fresh SMS OTP', detail: 'Opened WhatsApp on the victim phone and verified the 6-digit SMS code, which instantly kicked the attacker session off.' },
      { title: 'Audited and removed Linked Devices', detail: 'Opened Settings → Linked Devices and signed out of every unfamiliar WhatsApp Web browser.' },
      { title: 'Enabled Two-Step Verification PIN', detail: 'Set a unique 6-digit PIN plus recovery email under Account → Two-step verification so the number cannot be hijacked again.' },
      { title: 'Warned contacts via Status & broadcast', detail: 'Posted a short alert letting contacts know not to send money in response to earlier messages.' },
    ],
  },
  CMP009: {
    summary: 'Reinstated falsely flagged Gmail & Google Drive account through the official appeal form using academic context proof.',
    officialLink: 'https://accounts.google.com/signin/recovery',
    helpfulCount: 21,
    steps: [
      { title: 'Submitted official disabled-account appeal', detail: 'Signed in on a familiar laptop and clicked "Start Appeal" with a clear, calm explanation of the assignment email.' },
      { title: 'Verified recovery phone number', detail: 'Confirmed identity using the originally registered mobile number on the same home Wi-Fi.' },
      { title: 'Switched bulk mail to Google Groups / BCC', detail: 'After restoration, avoided sending large identical attachments to 40+ recipients in one burst.' },
    ],
  },
  CMP012: {
    summary: 'Restored creator Instagram account disabled by coordinated false reports via Meta grievance escalation.',
    officialLink: 'https://help.instagram.com/366993040048856',
    helpfulCount: 47,
    steps: [
      { title: 'Documented original content ownership', detail: 'Collected raw video files, creation dates, and screenshots showing the page was educational.' },
      { title: 'Submitted in-app review + reference ID', detail: 'Filed the standard "Disagree with decision" request and saved the confirmation screenshot.' },
      { title: 'Escalated to Meta Grievance Officer after 72h', detail: 'Forwarded the structured grievance summary with appeal reference ID. Account was reinstated within 48 hours of escalation.' },
    ],
  },
};

export async function runV2Migration() {
  // 1. Seed SupportDirectory (idempotent)
  const dirCount = await SupportDirectory.countDocuments();
  if (dirCount === 0) {
    await SupportDirectory.insertMany([...GOVERNMENT_DIRECTORY, ...COMPANY_DIRECTORY]);
    console.log(`[MigrateV2] Imported ${GOVERNMENT_DIRECTORY.length} govt portals & ${COMPANY_DIRECTORY.length} company routes.`);
  }

  // 2. Mark demo users as Verified so community comments work out of the box
  await User.updateOne(
    { email: 'admin@handoffsec.demo' },
    { $set: { isVerified: true, verificationBadge: 'Cyber Authority' } }
  );
  await User.updateOne(
    { email: 'citizen@handoffsec.demo' },
    { $set: { isVerified: true, verificationBadge: 'Verified Citizen' } }
  );
  await User.updateOne(
    { email: 'meera@handoffsec.demo' },
    { $set: { isVerified: true, verificationBadge: 'Verified Citizen' } }
  );

  // 3. Add extra generic self-help solutions if missing
  for (const sol of EXTRA_SOLUTIONS) {
    await SolutionArticle.updateOne({ slug: sol.slug }, { $setOnInsert: sol }, { upsert: true });
  }

  // 4. Enrich existing curated resolved complaints with Reddit-style step-by-step guides & public flag
  for (const [code, guide] of Object.entries(RESOLVED_GUIDES)) {
    const doc = await Complaint.findOne({ complaintId: code });
    if (doc) {
      doc.isPublicCase = true;
      if (!doc.resolutionGuide?.steps?.length) {
        doc.resolutionGuide = guide;
      }
      await doc.save();
    }
  }

  // Ensure CMP001 & CMP005 are public non-sensitive demo threads too so verified users can comment
  await Complaint.updateMany(
    { complaintId: { $in: ['CMP001', 'CMP002', 'CMP005', 'CMP011'] } },
    { $set: { isPublicCase: true } }
  );

  // 5. Seed example Fraud Call & Sexual Harassment complaints + custom category example if absent
  const admin = await User.findOne({ email: 'admin@handoffsec.demo' }).lean();
  const citizen = await User.findOne({ email: 'citizen@handoffsec.demo' }).lean();
  if (admin && citizen) {
    const existsFraudCall = await Complaint.findOne({ title: /Digital arrest fraud call/i });
    if (!existsFraudCall) {
      const count = await Complaint.countDocuments();
      const fc = await Complaint.create({
        complaintId: `CMP${count + 1}`,
        userId: citizen._id,
        platform: 'Phone / Call / SMS',
        platformGroup: toPlatformGroup('Phone / Call / SMS'),
        category: 'Fraud calls',
        aiCluster: 'Fraud Calls & Vishing Scams',
        title: 'Digital arrest fraud call claiming customs parcel seizure',
        description:
          'Received a WhatsApp/phone call from a person pretending to be a customs officer claiming an illegal parcel was booked in my name. They tried to force a video call transfer of ₹25,000. I disconnected and reported immediately.',
        aiSummary: 'Vishing / digital-arrest impersonation call attempt targeting citizen. Routed to Kerala Cyber Crime Police Nodal Officer.',
        priority: 'High',
        status: 'Resolved',
        escalationStage: 'Resolution',
        platformAuthority: 'Kerala Cyber Crime Police – SP Cyber Crime (Nodal Officer)',
        routedEmail: 'spcyberops.pol@kerala.gov.in',
        isPublicCase: true,
        resolutionGuide: {
          summary: 'Disconnected safely with zero financial loss, blocked caller, and submitted official number report on Sanchar Saathi.',
          officialLink: 'https://sancharsaathi.gov.in/sfc/',
          helpfulCount: 52,
          steps: [
            { title: 'Hung up without paying or sharing OTP', detail: 'Remember: law enforcement never conducts "digital arrest" or demands money over video calls.' },
            { title: 'Saved caller number & call log screenshot', detail: 'Kept number, time, and WhatsApp profile screenshot for evidence.' },
            { title: 'Reported number on Sanchar Saathi / Chakshu', detail: 'Submitted suspected fraud communication report to help telecom authorities disconnect the line.' },
          ],
        },
        financialFraudDetails: {
          isFinancialFraud: false,
          called1930: true,
          state: 'Kerala',
          routedEmail: 'spcyberops.pol@kerala.gov.in',
          routedOrganisation: 'Kerala Cyber Crime Police – SP Cyber Crime (Nodal Officer)',
        },
        authorizationConfirmed: true,
        authorizedAt: new Date(),
      });

      await Comment.create({
        complaintId: fc._id,
        authorId: admin._id,
        authorName: admin.name,
        authorRole: 'admin',
        authorVerified: true,
        authorBadge: 'Cyber Authority',
        message: 'Great job disconnecting early. We added the step-by-step guide on the right so other citizens know how to respond to digital-arrest fraud calls.',
        visibility: 'public',
        isHelpfulTip: true,
      });
    }

    const existsHarassment = await Complaint.findOne({ category: 'Sexual harassment' });
    if (!existsHarassment) {
      const count = await Complaint.countDocuments();
      await Complaint.create({
        complaintId: `CMP${count + 1}`,
        userId: citizen._id,
        platform: 'Instagram',
        platformGroup: toPlatformGroup('Instagram'),
        category: 'Sexual harassment',
        aiCluster: 'Sexual Harassment & Online Abuse',
        title: 'Confidential report: unwanted abusive messages & extortion threat',
        description:
          'Anonymous Instagram handle sending repeated harassing messages and threatening to circulate manipulated images. Screenshots retained privately.',
        aiSummary: 'Sensitive online harassment / extortion complaint. Strictly private — routed to Kerala SP Cyber Crime Nodal Officer.',
        priority: 'Critical',
        status: 'Under review',
        escalationStage: 'Government Authority Escalation',
        platformAuthority: 'Kerala Cyber Crime Police – SP Cyber Crime (Nodal Officer)',
        routedEmail: 'spcyberops.pol@kerala.gov.in',
        isPublicCase: false,
        isSensitive: true,
        authorizationConfirmed: true,
        authorizedAt: new Date(),
      });
    }

    const existsCustom = await Complaint.findOne({ isCustomCategory: true });
    if (!existsCustom) {
      const count = await Complaint.countDocuments();
      await Complaint.create({
        complaintId: `CMP${count + 1}`,
        userId: citizen._id,
        platform: 'Instagram',
        platformGroup: toPlatformGroup('Instagram'),
        category: 'Creator handle shadowban & locked',
        isCustomCategory: true,
        aiCluster: 'Account Disabled / Suspended',
        title: 'Custom report: account suddenly restricted & disabled after brand collab',
        description: 'My creator account suddenly got restricted and disabled after posting a giveaway reel. Entered a custom category to describe the exact issue.',
        aiSummary: 'User-defined custom category clustered automatically into Account Disabled / Suspended by AI engine.',
        priority: 'Medium',
        status: 'Pending',
        escalationStage: 'Complaint Submitted',
        isPublicCase: true,
        authorizationConfirmed: false,
      });
    }
  }

  // 6. Run AI clustering across ALL complaints (only fills missing clusters to stay fast on reboot)
  const missingClusterCount = await Complaint.countDocuments({ $or: [{ aiCluster: '' }, { aiCluster: { $exists: false } }] });
  if (missingClusterCount > 0) {
    const result = await runAIClustering({ persist: true });
    console.log(`[MigrateV2] AI clustered ${result.totalProcessed} complaints into ${result.clusters.length} unified groups.`);
  }
}
