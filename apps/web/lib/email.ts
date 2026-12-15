import nodemailer from 'nodemailer';

export interface EmailOptions {
  to: string;
  subject: string;
  text?: string;
  html?: string;
  attachments?: Array<{
    filename: string;
    content?: Buffer | string;
    path?: string;
    contentType?: string;
  }>;
}

export function isEmailConfigured(): boolean {
  if (process.env.NODE_ENV !== 'production' && process.env.SMTP_TEST_MODE === 'mock') {
    return true;
  }
  return Boolean(process.env.SMTP_USER && process.env.SMTP_PASSWORD);
}

export function createSmtpTransport() {
  const host = process.env.SMTP_HOST || 'smtp.hostinger.com';
  const port = parseInt(process.env.SMTP_PORT || '465', 10);
  const secure = process.env.SMTP_SECURE === 'true' || port === 465;
  const user = process.env.SMTP_USER || '';
  const pass = process.env.SMTP_PASSWORD || '';

  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: user && pass ? { user, pass } : undefined,
    tls: {
      rejectUnauthorized: process.env.NODE_ENV === 'production'
    }
  });
}

export async function sendInvoiceEmail(options: EmailOptions): Promise<{ success: boolean; messageId?: string; error?: string }> {
  if (process.env.NODE_ENV !== 'production' && process.env.SMTP_TEST_MODE === 'mock') {
    return { success: true, messageId: `mock-${Date.now()}@infiknit.test` };
  }
  try {
    const transport = createSmtpTransport();
    const from = process.env.SMTP_FROM || 'InfiKnit Apparel <notifications@infiknitapparel.in>';

    const info = await transport.sendMail({
      from,
      to: options.to,
      subject: options.subject,
      text: options.text,
      html: options.html,
      attachments: options.attachments
    });

    console.log(`[SMTP] Invoice email dispatched to ${options.to}. MessageId: ${info.messageId}`);
    return { success: true, messageId: info.messageId };
  } catch (err: any) {
    console.error(`[SMTP ERROR] Failed to send email to ${options.to}:`, err.message);
    return { success: false, error: err.message };
  }
}
