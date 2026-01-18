import { NextRequest, NextResponse } from "next/server";
import sgMail from "@sendgrid/mail";

// ===========================
// CONFIGURATION
// ===========================
const allowedOrigin = "https://rwdalhulu.com";
const corsHeaders = {
  "Access-Control-Allow-Origin": allowedOrigin,
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

// Rate limiting configuration
const RATE_LIMIT_WINDOW_MS = 60 * 1000; // 1 minute
const RATE_LIMIT_MAX_REQUESTS = 3;

// reCAPTCHA configuration
const RECAPTCHA_MIN_SCORE = 0.5;
const RECAPTCHA_VERIFY_URL = "https://www.google.com/recaptcha/api/siteverify";

// ===========================
// TYPES
// ===========================
interface ContactFormRequest {
  name: string;
  email: string;
  phone?: string;
  service?: string;
  message: string;
  source?: string;
  recaptchaToken: string;
}

interface RateLimitEntry {
  count: number;
  resetTime: number;
}

// ===========================
// RATE LIMITING (In-Memory Store)
// ===========================
const rateLimitStore = new Map<string, RateLimitEntry>();

function cleanupExpiredEntries() {
  const now = Date.now();
  for (const [ip, entry] of rateLimitStore.entries()) {
    if (now > entry.resetTime) {
      rateLimitStore.delete(ip);
    }
  }
}

function checkRateLimit(ip: string): boolean {
  cleanupExpiredEntries();
  
  const now = Date.now();
  const entry = rateLimitStore.get(ip);

  if (!entry) {
    rateLimitStore.set(ip, {
      count: 1,
      resetTime: now + RATE_LIMIT_WINDOW_MS,
    });
    return true;
  }

  if (now > entry.resetTime) {
    rateLimitStore.set(ip, {
      count: 1,
      resetTime: now + RATE_LIMIT_WINDOW_MS,
    });
    return true;
  }

  if (entry.count >= RATE_LIMIT_MAX_REQUESTS) {
    return false;
  }

  entry.count++;
  return true;
}

// ===========================
// reCAPTCHA VERIFICATION
// ===========================
async function verifyRecaptcha(token: string): Promise<boolean> {
  try {
    const secret = process.env.RECAPTCHA_SECRET_KEY;
    
    if (!secret) {
      console.error("RECAPTCHA_SECRET_KEY is not configured");
      return false;
    }

    const response = await fetch(RECAPTCHA_VERIFY_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: `secret=${secret}&response=${token}`,
    });

    const data = await response.json();

    if (!data.success) {
      console.warn("reCAPTCHA verification failed:", data["error-codes"]);
      return false;
    }

    // Check score (v3 only)
    if (data.score !== undefined && data.score < RECAPTCHA_MIN_SCORE) {
      console.warn(`reCAPTCHA score too low: ${data.score}`);
      return false;
    }

    return true;
  } catch (error) {
    console.error("Error verifying reCAPTCHA:", error);
    return false;
  }
}

// ===========================
// UTILITY FUNCTIONS
// ===========================
function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const realIp = request.headers.get("x-real-ip");
  
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  
  if (realIp) {
    return realIp.trim();
  }
  
  return "unknown";
}

function sanitizeInput(input: string): string {
  return input.trim().replace(/[<>]/g, "");
}

// ===========================
// EMAIL TEMPLATES
// ===========================
function getEmailTemplate(
  source: string,
  name: string,
  email: string,
  phone: string | undefined,
  service: string | undefined,
  message: string
): { subject: string; html: string } | null {
  const sanitizedName = sanitizeInput(name);
  const sanitizedEmail = sanitizeInput(email);
  const sanitizedPhone = phone ? sanitizeInput(phone) : undefined;
  const sanitizedService = service ? sanitizeInput(service) : undefined;
  const sanitizedMessage = sanitizeInput(message);

  if (source === "oogtech") {
    return {
      subject: "رسالة جديدة من موقع أوج الإبداع",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9f9f9;">
          <div style="background-color: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
            <h1 style="color: #333; text-align: center; margin-bottom: 30px;">رسالة جديدة من موقع أوج الإبداع</h1>
            <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
              <p><strong>الاسم:</strong> ${sanitizedName}</p>
              <p><strong>البريد الإلكتروني:</strong> ${sanitizedEmail}</p>
              ${sanitizedPhone ? `<p><strong>رقم الهاتف:</strong> ${sanitizedPhone}</p>` : ""}
              ${sanitizedService ? `<p><strong>الخدمة المطلوبة:</strong> ${sanitizedService}</p>` : ""}
            </div>
            <div style="background-color: #e9ecef; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
              <h3>الرسالة:</h3>
              <p style="white-space: pre-wrap;">${sanitizedMessage}</p>
            </div>
            <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #dee2e6;">
              <p style="color: #6c757d; margin: 0;">مع تحيات،<br/>فريق أوج الإبداع لتقنية المعلومات</p>
            </div>
          </div>
        </div>
      `,
    };
  } else if (source === "rawaed") {
    return {
      subject: "رسالة جديدة من موقع روائد الحلول",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9f9f9;">
          <div style="background-color: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
            <h1 style="color: #333; text-align: center; margin-bottom: 30px;">رسالة جديدة من موقع روائد الحلول</h1>
            <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
              <p><strong>الاسم:</strong> ${sanitizedName}</p>
              <p><strong>البريد الإلكتروني:</strong> ${sanitizedEmail}</p>
              ${sanitizedPhone ? `<p><strong>رقم الهاتف:</strong> ${sanitizedPhone}</p>` : ""}
              ${sanitizedService ? `<p><strong>الخدمة المطلوبة:</strong> ${sanitizedService}</p>` : ""}
            </div>
            <div style="background-color: #e9ecef; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
              <h3>الرسالة:</h3>
              <p style="white-space: pre-wrap;">${sanitizedMessage}</p>
            </div>
            <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #dee2e6;">
              <p style="color: #6c757d; margin: 0;">مع تحيات،<br/>فريق روائد الحلول</p>
            </div>
          </div>
        </div>
      `,
    };
  }

  return null;
}

// ===========================
// HANDLERS
// ===========================
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: corsHeaders,
  });
}

export async function POST(request: NextRequest) {
  try {
    // 1. Get client IP
    const clientIp = getClientIp(request);
    console.log(`Contact request from IP: ${clientIp}`);

    // 2. Check rate limit
    if (!checkRateLimit(clientIp)) {
      console.warn(`Rate limit exceeded for IP: ${clientIp}`);
      return NextResponse.json(
        { error: "Too many requests. Please try again later." },
        { status: 429, headers: corsHeaders }
      );
    }

    // 3. Parse request body
    const body: ContactFormRequest = await request.json();
    const { name, email, phone, service, message, source, recaptchaToken } = body;

    // 4. Validate required fields
    if (!name?.trim() || !email?.trim() || !message?.trim()) {
      console.log("Validation failed: missing required fields");
      return NextResponse.json(
        { error: "Name, email, and message are required." },
        { status: 400, headers: corsHeaders }
      );
    }

    // 5. Validate source
    if (!source || (source !== "oogtech" && source !== "rawaed")) {
      console.log(`Invalid source: ${source}`);
      return NextResponse.json(
        { error: "Invalid or missing source. Must be 'oogtech' or 'rawaed'." },
        { status: 400, headers: corsHeaders }
      );
    }

    // 6. Verify reCAPTCHA token
    if (!recaptchaToken) {
      console.log("Missing reCAPTCHA token");
      return NextResponse.json(
        { error: "reCAPTCHA token is required." },
        { status: 400, headers: corsHeaders }
      );
    }

    const isRecaptchaValid = await verifyRecaptcha(recaptchaToken);
    if (!isRecaptchaValid) {
      console.warn(`reCAPTCHA verification failed for IP: ${clientIp}`);
      return NextResponse.json(
        { error: "reCAPTCHA verification failed. Please try again." },
        { status: 403, headers: corsHeaders }
      );
    }

    // 7. Validate environment variables
    const sendGridApiKey = process.env.SEND_GRID_API_KEY;
    const sendGridFromEmail = process.env.SENDGRID_FROM_EMAIL;
    const companyEmail = process.env.COMPANY_EMAIL1;

    if (!sendGridApiKey || !sendGridFromEmail || !companyEmail) {
      console.error("Missing required environment variables");
      return NextResponse.json(
        { error: "Server configuration error." },
        { status: 500, headers: corsHeaders }
      );
    }

    // 8. Get email template
    const template = getEmailTemplate(source, name, email, phone, service, message);
    if (!template) {
      console.error(`Failed to generate template for source: ${source}`);
      return NextResponse.json(
        { error: "Failed to generate email template." },
        { status: 500, headers: corsHeaders }
      );
    }

    // 9. Initialize SendGrid
    sgMail.setApiKey(sendGridApiKey);

    // 10. Send email via SendGrid
    try {
      const [response] = await sgMail.send({
        from: sendGridFromEmail,
        to: companyEmail,
        subject: template.subject,
        html: template.html,
      });

      console.log(`Email sent successfully via SendGrid. Status: ${response.statusCode}`);

      return NextResponse.json(
        { message: "Email sent successfully.", statusCode: response.statusCode },
        { status: 200, headers: corsHeaders }
      );
    } catch (error: any) {
      console.error("SendGrid API error:", error);
      
      // Provide more detailed error information
      let errorMessage = "Failed to send email.";
      if (error.response) {
        const statusCode = error.response.statusCode || error.response.status;
        const errors = error.response.body?.errors || [];
        
        if (statusCode === 401) {
          errorMessage = "SendGrid authentication failed. Please check your API key and permissions.";
        } else if (statusCode === 403) {
          errorMessage = "SendGrid access denied. Please verify your sender email and account settings.";
        } else if (errors.length > 0) {
          errorMessage = `SendGrid error: ${errors[0].message || "Unknown error"}`;
        }
        
        console.error("SendGrid error details:", {
          statusCode,
          errors: errors,
          body: error.response.body,
        });
      }
      
      return NextResponse.json(
        { error: errorMessage },
        { status: 500, headers: corsHeaders }
      );
    }
  } catch (err) {
    console.error("Error in contact API:", err);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500, headers: corsHeaders }
    );
  }
}
