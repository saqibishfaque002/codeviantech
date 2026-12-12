import { NextRequest, NextResponse } from "next/server";
import { sendInquiryEmails } from "@/lib/resend";
import { getDbPool } from "@/lib/db";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, email, company, service, budget, message } = body;

    // Validation
    if (!name || !email || !service || !message) {
      return NextResponse.json(
        { error: "Please fill in all required fields (Name, Email, Service, Message)." },
        { status: 400 }
      );
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: "Please provide a valid email address." },
        { status: 400 }
      );
    }

    if ([name, email, company, service, budget].some((v) => v && String(v).length > 255) || String(message).length > 10000) {
      return NextResponse.json(
        { error: "One of the fields is too long. Please shorten it and try again." },
        { status: 400 }
      );
    }

    // Save the lead so it appears in the admin Inquiries panel (status defaults to "new").
    // A DB failure must not lose the lead, so the email is still sent below.
    try {
      await getDbPool().execute(
        `INSERT INTO inquiries (name, email, company, service, budget, message, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, 'new', UTC_TIMESTAMP(), UTC_TIMESTAMP())`,
        [String(name), String(email), company ? String(company) : null, String(service), budget ? String(budget) : null, String(message)]
      );
    } catch (dbErr) {
      console.error("API /contact: failed to save inquiry:", dbErr);
    }

    // Trigger Resend email service
    const result = await sendInquiryEmails({
      name,
      email,
      company,
      service,
      budget,
      message,
    });

    return NextResponse.json({
      success: true,
      message: "Thank you! Your project inquiry has been delivered to our engineering team.",
      details: result,
    });
  } catch (err: any) {
    console.error("API /contact error:", err);
    return NextResponse.json(
      { error: "Internal server error occurred while processing your inquiry." },
      { status: 500 }
    );
  }
}
