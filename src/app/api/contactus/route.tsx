import nodemailer from "nodemailer";
import { NextRequest, NextResponse } from "next/server";
import { contactFormRateLimiter } from "@/lib/rateLimit";

const allowedOrigin = "https://rwdalhulu.com";
const corsHeaders = {
  "Access-Control-Allow-Origin": allowedOrigin,
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: corsHeaders,
  });
}

// Define request body type
interface ContactFormRequest {
  name: string;
  email: string;
  phone?: string;
  service?: string;
  message: string;
  source?: string;
  recaptchaToken: string;
}

// Helper function to sanitize input (remove script tags and basic HTML)
function sanitizeInput(input: string): string {
  return input
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/<[^>]+>/g, "")
    .trim();
}

// Helper function to validate email format
function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

// Helper function to verify reCAPTCHA token
async function verifyRecaptcha(token: string): Promise<{ success: boolean; score?: number; error?: string }> {
  const secretKey = process.env.RECAPTCHA_SECRET_KEY;
  
  if (!secretKey) {
    console.error("RECAPTCHA_SECRET_KEY is not configured");
    return { success: false, error: "reCAPTCHA not configured" };
  }

  if (!token || token.trim() === "") {
    return { success: false, error: "reCAPTCHA token is missing" };
  }

  try {
    const params = new URLSearchParams();
    params.append("secret", secretKey);
    params.append("response", token);

    const response = await fetch("https://www.google.com/recaptcha/api/siteverify", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
    });

    const data = await response.json();
    
    // For reCAPTCHA v3, check both success and score (score >= 0.5 is typically human)
    const isValid = data.success === true && (data.score === undefined || data.score >= 0.5);
    
    return {
      success: isValid,
      score: data.score,
      error: isValid ? undefined : data["error-codes"]?.[0] || "reCAPTCHA verification failed",
    };
  } catch (error) {
    console.error("reCAPTCHA verification error:", error);
    return { success: false, error: "Failed to verify reCAPTCHA" };
  }
}

export async function POST(request: NextRequest) {
  try {
    // ------------------
    // Rate Limiting Check
    // ------------------
    const clientIp =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "unknown";

    const rateLimitResult = contactFormRateLimiter.checkLimit(clientIp);
    
    if (!rateLimitResult.allowed) {
      console.warn(`Rate limit exceeded for IP: ${clientIp}`);
      return NextResponse.json(
        { error: "Too many requests. Please try again later." },
        { status: 429, headers: corsHeaders }
      );
    }

    // ------------------
    // Parse and Validate Request Body
    // ------------------
    const body: ContactFormRequest = await request.json();
    console.log("Received data:", { ...body, recaptchaToken: body.recaptchaToken ? "[PRESENT]" : "[MISSING]" });

    const { name, email, phone, service, message, source, recaptchaToken } = body;

    // ------------------
    // reCAPTCHA Verification
    // ------------------
    const recaptchaResult = await verifyRecaptcha(recaptchaToken);
    if (!recaptchaResult.success) {
      console.warn(`reCAPTCHA verification failed for IP: ${clientIp}`, recaptchaResult.error);
      return NextResponse.json(
        { error: "Security verification failed. Please try again." },
        { status: 400, headers: corsHeaders }
      );
    }

    // ------------------
    // Enhanced Input Validation
    // ------------------
    // Basic required field check
    if (!name?.trim() || !email?.trim() || !message?.trim()) {
      console.log("Validation failed: missing required fields", { name: !!name, email: !!email, message: !!message });
      return NextResponse.json(
        { error: "All fields are required." },
        { status: 400, headers: corsHeaders }
      );
    }

    // Sanitize and validate input lengths
    const sanitizedName = sanitizeInput(name);
    const sanitizedEmail = email.trim().toLowerCase();
    const sanitizedMessage = sanitizeInput(message);
    const sanitizedPhone = phone ? phone.trim() : undefined;
    const sanitizedService = service ? sanitizeInput(service) : undefined;

    // Length validation
    if (sanitizedName.length > 100) {
      return NextResponse.json(
        { error: "Name is too long (maximum 100 characters)." },
        { status: 400, headers: corsHeaders }
      );
    }

    if (sanitizedEmail.length > 255) {
      return NextResponse.json(
        { error: "Email is too long (maximum 255 characters)." },
        { status: 400, headers: corsHeaders }
      );
    }

    if (!isValidEmail(sanitizedEmail)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400, headers: corsHeaders }
      );
    }

    if (sanitizedMessage.length > 2000) {
      return NextResponse.json(
        { error: "Message is too long (maximum 2000 characters)." },
        { status: 400, headers: corsHeaders }
      );
    }

    if (sanitizedPhone && sanitizedPhone.length > 20) {
      return NextResponse.json(
        { error: "Phone number is too long (maximum 20 characters)." },
        { status: 400, headers: corsHeaders }
      );
    }

    if (sanitizedService && sanitizedService.length > 100) {
      return NextResponse.json(
        { error: "Service name is too long (maximum 100 characters)." },
        { status: 400, headers: corsHeaders }
      );
    }

    // Use sanitized values for processing
    const processedName = sanitizedName;
    const processedEmail = sanitizedEmail;
    const processedMessage = sanitizedMessage;

    // ------------------
    // Select Template
    // ------------------
    let htmlContent = "";
    let mailFrom = "";
    let mailSubject = "";
    let signature = "";

    if (source === "oogtech") {
      mailFrom = "OGG Team <noreply@oogtech.com.sa>";
      mailSubject = "رسالة جديدة من موقع أوج الإبداع";
      signature = "فريق أوج الإبداع لتقنية المعلومات";

      htmlContent = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9f9f9;">
          <div style="background-color: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
            <h1 style="color: #333; text-align: center; margin-bottom: 30px;">رسالة جديدة من موقع أوج الإبداع</h1>
            <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
              <p><strong>الاسم:</strong> ${processedName}</p>
              <p><strong>البريد الإلكتروني:</strong> ${processedEmail}</p>
              ${sanitizedPhone ? `<p><strong>رقم الهاتف:</strong> ${sanitizedPhone}</p>` : ""}
              ${
                sanitizedService
                  ? `<p><strong>الخدمة المطلوبة:</strong> ${sanitizedService}</p>`
                  : ""
              }
            </div>
            <div style="background-color: #e9ecef; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
              <h3>الرسالة:</h3>
              <p style="white-space: pre-wrap;">${processedMessage}</p>
            </div>
            <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #dee2e6;">
              <p style="color: #6c757d; margin: 0;">مع تحيات،<br/>${signature}</p>
            </div>
          </div>
        </div>
      `;
    } else if (source === "rawaed") {
      mailFrom = "Rawaed Team <noreply@rwdalhulu.com>";
      mailSubject = "رسالة جديدة من موقع روائد الحلول";
      signature = "فريق روائد الحلول";

      htmlContent = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9f9f9;">
          <div style="background-color: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
            <h1 style="color: #333; text-align: center; margin-bottom: 30px;">رسالة جديدة من موقع روائد الحلول</h1>
            <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
              <p><strong>الاسم:</strong> ${processedName}</p>
              <p><strong>البريد الإلكتروني:</strong> ${processedEmail}</p>
              ${sanitizedPhone ? `<p><strong>رقم الهاتف:</strong> ${sanitizedPhone}</p>` : ""}
              ${
                sanitizedService
                  ? `<p><strong>الخدمة المطلوبة:</strong> ${sanitizedService}</p>`
                  : ""
              }
            </div>
            <div style="background-color: #e9ecef; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
              <h3>الرسالة:</h3>
              <p style="white-space: pre-wrap;">${processedMessage}</p>
            </div>
            <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #dee2e6;">
              <p style="color: #6c757d; margin: 0;">مع تحيات،<br/>${signature}</p>
            </div>
          </div>
        </div>
      `;
    } else {
      return NextResponse.json(
        { error: "Unknown source. Please specify oogtech or rawaed." },
        { status: 400, headers: corsHeaders }
      );
    }

    // Configure transporter
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    // email options
    const mailOptions = {
      from: mailFrom,
      to: [process.env.COMPANY_EMAIL1].join(","),
      subject: mailSubject,
      html: htmlContent,
    };

    // Send the email
    await transporter.sendMail(mailOptions);

    return NextResponse.json(
      { message: "email sent successfully." },
      { status: 200, headers: corsHeaders }
    );
  } catch (err) {
    console.error("Error in contact API:", err);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500, headers: corsHeaders }
    );
  }
}
