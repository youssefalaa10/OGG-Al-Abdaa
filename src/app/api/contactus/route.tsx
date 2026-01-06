import nodemailer from "nodemailer";
import { NextRequest, NextResponse } from "next/server";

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

// Define request body type with UPPERCASE keys
interface ContactFormRequest {
  name: string;
  email: string;
  phone?: string;
  service?: string;
  message: string;
  source?: string;
}

export async function POST(request: NextRequest) {
  try {
    const body: ContactFormRequest = await request.json();
    console.log("Received data:", body);

    const { name, email, phone, service, message, source } = body;

    // Validate input
    if (!name?.trim() || !email?.trim() || !message?.trim()) {
      console.log("Validation failed:", { name, email, message });
      return NextResponse.json(
        { error: "All fields are required." },
        { status: 400, headers: corsHeaders }
      );
    }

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
              <p><strong>الاسم:</strong> ${name}</p>
              <p><strong>البريد الإلكتروني:</strong> ${email}</p>
              ${phone ? `<p><strong>رقم الهاتف:</strong> ${phone}</p>` : ""}
              ${
                service
                  ? `<p><strong>الخدمة المطلوبة:</strong> ${service}</p>`
                  : ""
              }
            </div>
            <div style="background-color: #e9ecef; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
              <h3>الرسالة:</h3>
              <p style="white-space: pre-wrap;">${message}</p>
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
              <p><strong>الاسم:</strong> ${name}</p>
              <p><strong>البريد الإلكتروني:</strong> ${email}</p>
              ${phone ? `<p><strong>رقم الهاتف:</strong> ${phone}</p>` : ""}
              ${
                service
                  ? `<p><strong>الخدمة المطلوبة:</strong> ${service}</p>`
                  : ""
              }
            </div>
            <div style="background-color: #e9ecef; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
              <h3>الرسالة:</h3>
              <p style="white-space: pre-wrap;">${message}</p>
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
