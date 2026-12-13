import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

interface EnquiryPayload {
  name: string;
  role: string;
  schoolName: string;
  city?: string;
  email: string;
  phone: string;
  enquiryType: string;
  grades?: string;
  studentCount?: string;
  message?: string;
  website?: string; // honeypot
}

const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 5;
const ipRequests = new Map<string, { count: number; resetAt: number }>();

function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return req.headers.get("x-real-ip")?.trim() || "unknown";
}

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = ipRequests.get(ip);

  if (!entry || now > entry.resetAt) {
    ipRequests.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return false;
  }

  if (entry.count >= RATE_LIMIT_MAX_REQUESTS) {
    return true;
  }

  entry.count += 1;
  return false;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as Partial<EnquiryPayload>;

    // Silent drop if honeypot is filled
    if (body.website && body.website.trim().length > 0) {
      return NextResponse.json({ success: true, id: null });
    }

    const clientIp = getClientIp(req);
    if (isRateLimited(clientIp)) {
      return NextResponse.json(
        { error: "Too many enquiries submitted. Please try again in a few minutes." },
        { status: 429 }
      );
    }

    const name = body.name?.trim() ?? "";
    const role = body.role?.trim() ?? "School Representative";
    const schoolName = body.schoolName?.trim() ?? "";
    const city = body.city?.trim() ?? "";
    const email = body.email?.trim() ?? "";
    const phone = body.phone?.trim() ?? "";
    const enquiryType = body.enquiryType?.trim() ?? "School Partnership";
    const grades = body.grades?.trim() ?? "";
    const studentCount = body.studentCount?.trim() ?? "";
    const message = body.message?.trim() ?? "";

    if (!name || !schoolName || !phone || !email) {
      return NextResponse.json(
        { error: "Please fill in your name, school/organization name, email, and phone number." },
        { status: 400 }
      );
    }

    if (!isValidEmail(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    // 1. Save to Supabase enquiries table via server-only admin client
    let dbSaved = false;
    let enquiryId: string | null = null;
    const adminClient = createSupabaseAdminClient();

    if (adminClient) {
      try {
        const { data: inserted, error: insertError } = await adminClient
          .from("enquiries")
          .insert({
            name,
            role,
            school_name: schoolName,
            city: city || null,
            email,
            phone,
            enquiry_type: enquiryType,
            grades: grades || null,
            student_count: studentCount || null,
            message: message || null,
            status: "new",
            email_sent: false,
          })
          .select("id")
          .single();

        if (insertError) {
          console.error("Failed to save enquiry to database:", insertError.message);
        } else if (inserted?.id) {
          dbSaved = true;
          enquiryId = inserted.id;
        }
      } catch (dbErr) {
        console.error("Unexpected database error saving enquiry:", dbErr);
      }
    } else {
      console.error("Supabase admin client unavailable; skipping DB insert for enquiry.");
    }

    // 2. Send Resend email notification independently
    let emailSent = false;
    let resendId: string | null = null;
    const apiKey = process.env.RESEND_API_KEY;
    const toEmail = process.env.ENQUIRY_TO_EMAIL || "navdishaeducation@gmail.com";
    const fromEmail =
      process.env.ENQUIRY_FROM_EMAIL || "NavDisha Enquiries <onboarding@resend.dev>";

    if (apiKey) {
      try {
        const resend = new Resend(apiKey);
        const submittedAt = new Date().toLocaleString("en-IN", {
          timeZone: "Asia/Kolkata",
          dateStyle: "medium",
          timeStyle: "short",
        });

        const html = `
          <div style="font-family: Arial, Helvetica, sans-serif; max-width: 620px; margin: 0 auto; color: #0f1f4b; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
            <div style="background: #0f1f4b; color: #ffffff; padding: 20px 24px;">
              <p style="margin: 0; font-size: 12px; letter-spacing: 1px; text-transform: uppercase; color: #86efac;">NavDisha Education · New Enquiry</p>
              <h2 style="margin: 6px 0 0; font-size: 20px;">${escapeHtml(enquiryType)} — ${escapeHtml(schoolName)}</h2>
            </div>
            <div style="padding: 24px; background: #ffffff;">
              <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
                <tr>
                  <td style="padding: 8px 0; color: #64748b; width: 160px;">Contact Person</td>
                  <td style="padding: 8px 0; font-weight: 600;">${escapeHtml(name)} (${escapeHtml(role)})</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; color: #64748b;">School / Institution</td>
                  <td style="padding: 8px 0; font-weight: 600;">${escapeHtml(schoolName)}${city ? `, ${escapeHtml(city)}` : ""}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; color: #64748b;">Phone</td>
                  <td style="padding: 8px 0; font-weight: 600;"><a href="tel:${escapeHtml(phone)}" style="color: #16a34a; text-decoration: none;">${escapeHtml(phone)}</a></td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; color: #64748b;">Email</td>
                  <td style="padding: 8px 0;"><a href="mailto:${escapeHtml(email)}" style="color: #1d4ed8; text-decoration: none;">${escapeHtml(email)}</a></td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; color: #64748b;">Enquiry Type</td>
                  <td style="padding: 8px 0;">${escapeHtml(enquiryType)}</td>
                </tr>
                ${
                  grades
                    ? `<tr>
                        <td style="padding: 8px 0; color: #64748b;">Target Grades</td>
                        <td style="padding: 8px 0;">${escapeHtml(grades)}</td>
                      </tr>`
                    : ""
                }
                ${
                  studentCount
                    ? `<tr>
                        <td style="padding: 8px 0; color: #64748b;">Estimated Students</td>
                        <td style="padding: 8px 0;">${escapeHtml(studentCount)}</td>
                      </tr>`
                    : ""
                }
              </table>

              ${
                message
                  ? `<div style="margin-top: 16px; padding: 14px 16px; background: #f8fafc; border-left: 4px solid #16a34a; border-radius: 6px;">
                      <p style="margin: 0 0 4px; font-size: 12px; color: #64748b; text-transform: uppercase;">Message</p>
                      <p style="margin: 0; font-size: 14px; line-height: 1.5; white-space: pre-wrap;">${escapeHtml(message)}</p>
                    </div>`
                  : ""
              }

              <p style="margin-top: 20px; font-size: 12px; color: #94a3b8;">
                Submitted on ${escapeHtml(submittedAt)} IST via navdishaeducation.
              </p>
            </div>
          </div>
        `;

        const { data, error } = await resend.emails.send({
          from: fromEmail,
          to: toEmail.split(",").map((addr) => addr.trim()),
          replyTo: email,
          subject: `[NavDisha Enquiry] ${enquiryType} — ${schoolName} (${name})`,
          html,
        });

        if (error) {
          console.error("Resend error sending enquiry email:", error.message);
        } else {
          emailSent = true;
          resendId = data?.id ?? null;

          if (adminClient && enquiryId) {
            const { error: updateErr } = await adminClient
              .from("enquiries")
              .update({ email_sent: true })
              .eq("id", enquiryId);

            if (updateErr) {
              console.error("Failed to mark enquiry email_sent:", updateErr.message);
            }
          }
        }
      } catch (emailErr) {
        console.error("Unexpected email error sending enquiry:", emailErr);
      }
    } else {
      console.error("RESEND_API_KEY not configured; skipping enquiry email.");
    }

    if (!dbSaved && !emailSent) {
      return NextResponse.json(
        { error: "Unable to process your enquiry right now. Please try again shortly." },
        { status: 503 }
      );
    }

    return NextResponse.json({ success: true, id: enquiryId ?? resendId });
  } catch (err) {
    console.error("Enquiry API error:", err);
    return NextResponse.json(
      { error: "Unexpected error while processing your enquiry." },
      { status: 500 }
    );
  }
}
