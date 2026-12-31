import crypto from 'crypto';

function detectTargetType(rawTarget) {
  const target = rawTarget.trim();
  if (/^[a-f0-9]{32}$|^[a-f0-9]{40}$|^[a-f0-9]{64}$/i.test(target)) return 'hash';
  if (/^(?:\d{1,3}\.){3}\d{1,3}$/.test(target)) return 'ip';
  if (/^https?:\/\//i.test(target)) return 'url';
  if (/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(target)) return 'domain';
  return 'url';
}

function normalizeUrlForVtId(url) {
  return Buffer.from(url).toString('base64url');
}

async function scanWithVirusTotalV3(target, type) {
  const apiKey = process.env.VIRUSTOTAL_API_KEY;
  if (!apiKey) return null;

  const headers = { 'x-apikey': apiKey, Accept: 'application/json' };
  let endpoint = '';

  if (type === 'url') {
    const id = normalizeUrlForVtId(target.startsWith('http') ? target : `http://${target}`);
    endpoint = `https://www.virustotal.com/api/v3/urls/${id}`;
  } else if (type === 'domain') {
    endpoint = `https://www.virustotal.com/api/v3/domains/${encodeURIComponent(target)}`;
  } else if (type === 'ip') {
    endpoint = `https://www.virustotal.com/api/v3/ip_addresses/${encodeURIComponent(target)}`;
  } else {
    endpoint = `https://www.virustotal.com/api/v3/files/${encodeURIComponent(target)}`;
  }

  let res = await fetch(endpoint, { headers });

  // For unknown URLs, submit for analysis first (never visiting the URL ourselves)
  if (res.status === 404 && type === 'url') {
    const form = new URLSearchParams({ url: target.startsWith('http') ? target : `http://${target}` });
    const submitRes = await fetch('https://www.virustotal.com/api/v3/urls', {
      method: 'POST',
      headers: { ...headers, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form,
    });
    if (!submitRes.ok) throw new Error(`VT submit failed (${submitRes.status})`);
    const submitData = await submitRes.json();
    return {
      target,
      type,
      malicious: 0,
      suspicious: 0,
      harmless: 0,
      undetected: 0,
      totalEngines: 0,
      threatStatus: 'Queued for analysis',
      scanStatus: 'Queued',
      analysisId: submitData?.data?.id || '',
      mode: 'live-virustotal',
      vendors: [],
      scannedAt: new Date().toISOString(),
    };
  }

  if (!res.ok) throw new Error(`VT API returned ${res.status}`);
  const data = await res.json();
  const attrs = data?.data?.attributes || {};
  const stats = attrs.last_analysis_stats || {};
  const resultsObj = attrs.last_analysis_results || {};

  const malicious = Number(stats.malicious || 0);
  const suspicious = Number(stats.suspicious || 0);
  const harmless = Number(stats.harmless || 0);
  const undetected = Number(stats.undetected || 0);
  const totalEngines = malicious + suspicious + harmless + undetected;

  let threatStatus = 'Clean / No threats detected';
  if (malicious >= 5) threatStatus = 'Malicious';
  else if (malicious >= 1 || suspicious >= 2) threatStatus = 'Potentially malicious';
  else if (suspicious === 1) threatStatus = 'Low risk / Suspicious';

  const vendors = Object.entries(resultsObj)
    .filter(([, v]) => v.category === 'malicious' || v.category === 'suspicious')
    .slice(0, 8)
    .map(([name, v]) => ({
      name,
      result: v.result || v.category,
      category: v.category,
    }));

  if (vendors.length < 4) {
    Object.entries(resultsObj)
      .filter(([, v]) => v.category === 'harmless')
      .slice(0, 4 - vendors.length)
      .forEach(([name]) => vendors.push({ name, result: 'clean', category: 'harmless' }));
  }

  return {
    target,
    type,
    malicious,
    suspicious,
    harmless,
    undetected,
    totalEngines,
    threatStatus,
    scanStatus: 'Completed',
    mode: 'live-virustotal',
    reputation: attrs.reputation ?? null,
    vendors,
    scannedAt: new Date().toISOString(),
  };
}

// Safe heuristic offline demo engine — NEVER visits or downloads the target!
function analyzeSimulated(target, type) {
  const lower = target.toLowerCase();
  const hashInt = parseInt(crypto.createHash('sha256').update(lower).digest('hex').slice(0, 8), 16);

  let riskScore = 0;
  const indicators = [];

  if (type === 'url' || type === 'domain') {
    const suspiciousTlds = ['.xyz', '.top', '.click', '.tk', '.ml', '.ga', '.cf', '.vip', '.shop', '.buzz', '.zip'];
    if (suspiciousTlds.some((tld) => lower.includes(tld))) {
      riskScore += 4;
      indicators.push('High-risk top-level domain often used in phishing campaigns');
    }
    const keywords = ['login', 'verify', 'kyc', 'bonus', 'claim', 'free', 'reward', 'urgent', 'secure', 'update', 'wallet', 'gift', 'badge', 'apk', 'suspend', 'suspicious', 'scam', 'phish', 'bank', 'pay'];
    const hits = keywords.filter((k) => lower.includes(k));
    if (hits.length > 0) {
      riskScore += Math.min(hits.length * 2, 6);
      indicators.push(`Phishing keywords detected: ${hits.slice(0, 4).join(', ')}`);
    }
    if (lower.startsWith('http://')) {
      riskScore += 1;
      indicators.push('Unencrypted HTTP link');
    }
    if (lower.includes('xn--')) {
      riskScore += 4;
      indicators.push('Punycode homograph characters detected');
    }
    if (/^https?:\/\/\d{1,3}\./.test(lower)) {
      riskScore += 3;
      indicators.push('Direct IP address used instead of verified domain');
    }
    if (/(instagram|facebook|meta|whatsapp|telegram|google|paypal|amazon)/i.test(lower) && !/(^https?:\/\/)?(www\.)?(instagram\.com|facebook\.com|meta\.com|whatsapp\.com|telegram\.org|google\.com|paypal\.com|amazon\.in|amazon\.com)(\/|$)/i.test(lower)) {
      riskScore += 5;
      indicators.push('Possible brand impersonation domain');
    }
    if (lower.endsWith('.apk') || lower.endsWith('.exe')) {
      riskScore += 4;
      indicators.push('Executable or mobile installer download link');
    }
  } else if (type === 'ip') {
    const octets = target.split('.').map(Number);
    if (octets[0] === 185 || octets[0] === 45 || octets[0] === 103) {
      riskScore += 4;
      indicators.push('IP block frequently reported in abuse feeds');
    } else if (octets[0] === 10 || octets[0] === 192 || octets[0] === 127) {
      riskScore = 0;
      indicators.push('Private/reserved IP address range');
    }
  } else if (type === 'hash') {
    if (hashInt % 3 === 0) {
      riskScore += 6;
      indicators.push('Hash matches known heuristic sample pattern in demo feed');
    }
  }

  let malicious = 0;
  let suspicious = 0;
  if (riskScore >= 8) {
    malicious = 8 + (hashInt % 6);
    suspicious = 3 + (hashInt % 3);
  } else if (riskScore >= 4) {
    malicious = 3 + (hashInt % 5);
    suspicious = 2 + (hashInt % 2);
  } else if (riskScore >= 2) {
    malicious = 1;
    suspicious = 2;
  }

  const totalEngines = 92;
  const harmless = Math.max(40, totalEngines - malicious - suspicious - (18 + (hashInt % 12)));
  const undetected = Math.max(0, totalEngines - malicious - suspicious - harmless);

  let threatStatus = 'Clean / No threats detected';
  if (malicious >= 8) threatStatus = 'Malicious';
  else if (malicious >= 2 || suspicious >= 3) threatStatus = 'Potentially malicious';
  else if (malicious === 1 || suspicious >= 1) threatStatus = 'Low risk / Suspicious';

  const vendorNames = [
    'Google Safe Browsing',
    'Kaspersky',
    'ESET',
    'BitDefender',
    'Fortinet',
    'Microsoft Defender',
    'Avast',
    'Sophos',
  ];

  const vendors = vendorNames.map((name, idx) => {
    if (idx < Math.min(malicious, 5)) return { name, result: type === 'hash' ? 'malware' : 'phishing', category: 'malicious' };
    if (idx < Math.min(malicious, 5) + Math.min(suspicious, 2)) return { name, result: 'suspicious', category: 'suspicious' };
    return { name, result: 'clean', category: 'harmless' };
  });

  if (indicators.length === 0) {
    indicators.push('No high-risk lexical or heuristic indicators found');
  }

  return {
    target,
    type,
    malicious,
    suspicious,
    harmless,
    undetected,
    totalEngines,
    threatStatus,
    scanStatus: 'Completed',
    mode: 'simulated',
    indicators,
    vendors,
    privacyNotice: 'HandoffSec never visits suspicious URLs directly. Note: Live VirusTotal submissions may expose submitted URLs or samples to third-party security researchers — avoid submitting private links containing personal tokens.',
    scannedAt: new Date().toISOString(),
  };
}

export async function scanTarget(rawTarget, explicitType = '') {
  const target = String(rawTarget || '').trim();
  if (!target || target.length > 500) {
    throw new Error('Please provide a valid URL, domain, IP address, or file hash (max 500 chars).');
  }

  const type = explicitType && ['url', 'domain', 'ip', 'hash'].includes(explicitType)
    ? explicitType
    : detectTargetType(target);

  try {
    if (process.env.VIRUSTOTAL_API_KEY) {
      const live = await scanWithVirusTotalV3(target, type);
      if (live) {
        return {
          ...live,
          privacyNotice:
            'Scanned via live VirusTotal API v3. Submitted URLs or samples may be shared with security researchers — never submit private tokens or confidential documents.',
        };
      }
    }
  } catch (err) {
    console.warn('[VirusTotal] Live scan failed, falling back to simulated engine:', err.message);
  }

  return analyzeSimulated(target, type);
}
