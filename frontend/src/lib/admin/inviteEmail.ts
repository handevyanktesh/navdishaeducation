import { Resend } from "resend";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function sendInvitationEmail({
  email,
  role,
  schoolName,
  origin,
}: {
  email: string;
  role: string;
  schoolName: string;
  origin: string;
}): Promise<{ emailSent: boolean; emailWarning?: string }> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    return { emailSent: false, emailWarning: "RESEND_API_KEY not configured" };
  }

  try {
    const resend = new Resend(apiKey);
    const fromEmail =
      process.env.ENQUIRY_FROM_EMAIL?.trim() || "NavDisha Education <onboarding@resend.dev>";
    const signupUrl = `${origin}/signup`;
    const loginUrl = `${origin}/login`;

    const { error: sendError } = await resend.emails.send({
      from: fromEmail,
      to: email,
      subject: `You are invited to NavDisha Education (${schoolName})`,
      html: `
        <div style="font-family: Arial, Helvetica, sans-serif; max-width: 560px; margin: 0 auto; color: #0f1f4b; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
          <div style="background: #0f1f4b; color: #ffffff; padding: 20px 24px;">
            <p style="margin: 0; font-size: 12px; text-transform: uppercase; letter-spacing: 1px; color: #86efac;">NavDisha Education Portal</p>
            <h2 style="margin: 6px 0 0; font-size: 20px;">You&apos;re Invited as a ${escapeHtml(role.toUpperCase())}</h2>
          </div>
          <div style="padding: 24px; background: #ffffff; font-size: 14px; line-height: 1.6;">
            <p>Hello,</p>
            <p>You have been invited to join <strong>${escapeHtml(schoolName)}</strong> on the <strong>NavDisha Education</strong> platform as a <strong>${escapeHtml(role)}</strong>.</p>
            <p>To activate your account automatically:</p>
            <ul>
              <li>Sign up using this exact email (<strong>${escapeHtml(email)}</strong>) and verify the 6-digit OTP code at <a href="${escapeHtml(signupUrl)}">${escapeHtml(signupUrl)}</a>, <strong>or</strong></li>
              <li>Continue with Google using this email at <a href="${escapeHtml(loginUrl)}">${escapeHtml(loginUrl)}</a>.</li>
            </ul>
            <p style="color: #64748b; font-size: 12px; margin-top: 20px;">NavDisha Education · Empowering Schools. Enriching Students.</p>
          </div>
        </div>
      `,
    });

    if (sendError) {
      return { emailSent: false, emailWarning: sendError.message };
    }
    return { emailSent: true };
  } catch (err) {
    return {
      emailSent: false,
      emailWarning: err instanceof Error ? err.message : "Failed to send invite email",
    };
  }
}
