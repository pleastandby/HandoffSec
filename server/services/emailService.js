import nodemailer from 'nodemailer';
import crypto from 'crypto';

let cachedTransporter = null;
let deliveryMode = 'simulated-smtp';

function getTransporter() {
  if (cachedTransporter) return { transporter: cachedTransporter, mode: deliveryMode };

  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    cachedTransporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
    deliveryMode = 'smtp';
  } else {
    // Nodemailer built-in JSON transport generates a real RFC-2822 message without sending externally
    cachedTransporter = nodemailer.createTransport({ jsonTransport: true });
    deliveryMode = 'simulated-smtp';
  }

  return { transporter: cachedTransporter, mode: deliveryMode };
}

export function getEmailMode() {
  return process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS
    ? 'smtp'
    : 'simulated-smtp';
}

export async function sendEscalationEmail({ to, subject, text, html, complaintId }) {
  const { transporter, mode } = getTransporter();
  const from = process.env.SMTP_FROM || 'HandoffSec Grievance Desk <no-reply@handoffsec.demo>';

  try {
    const info = await transporter.sendMail({
      from,
      to,
      subject,
      text,
      html,
      headers: {
        'X-HandoffSec-Complaint-ID': complaintId || 'N/A',
      },
    });

    const proofRef = info.messageId
      ? info.messageId.replace(/[<>]/g, '').slice(0, 36)
      : `PROOF-${complaintId}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    return {
      ok: true,
      mode,
      proofRef,
      recipient: to,
      disclaimer:
        mode === 'smtp'
          ? 'Email dispatched via configured SMTP. Dispatch proof does not guarantee official registration with the recipient authority.'
          : 'Simulated Nodemailer dispatch recorded for prototype demo (configure SMTP_* env vars to send real emails). Dispatch proof does not constitute official complaint registration.',
    };
  } catch (err) {
    console.warn('[Email] Send error:', err.message);
    return {
      ok: false,
      mode,
      proofRef: `LOCAL-${complaintId}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      recipient: to,
      error: err.message,
      disclaimer: 'Email transport encountered an error; escalation event logged locally.',
    };
  }
}
