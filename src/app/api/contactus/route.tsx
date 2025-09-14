import nodemailer from "nodemailer";
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    console.log("Received data:", body);

    const { clientName, clientEmail, message, phone, service } = body;

    // Validate input
    if (!clientName?.trim() || !clientEmail?.trim() || !message?.trim()) {
      console.log("Validation failed:", { clientName, clientEmail, message });
      return NextResponse.json(
        { error: "All fields are required." },
        { status: 400 }
      );
    }

    // Prepare email content
    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9f9f9;">
        <div style="background-color: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
          <h1 style="color: #333; text-align: center; margin-bottom: 30px;">رسالة جديدة من موقع أوج الإبداع</h1>
          <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
            <p style="margin: 10px 0;"><strong>الاسم:</strong> ${clientName}</p>
            <p style="margin: 10px 0;"><strong>البريد الإلكتروني:</strong> ${clientEmail}</p>
            ${
              phone
                ? `<p style="margin: 10px 0;"><strong>رقم الهاتف:</strong> ${phone}</p>`
                : ""
            }
            ${
              service
                ? `<p style="margin: 10px 0;"><strong>الخدمة المطلوبة:</strong> ${service}</p>`
                : ""
            }
          </div>
          <div style="background-color: #e9ecef; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
            <h3 style="color: #495057; margin-bottom: 15px;">الرسالة:</h3>
            <p style="color: #6c757d; line-height: 1.6; white-space: pre-wrap;">${message}</p>
          </div>
          <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #dee2e6;">
            <p style="color: #6c757d; margin: 0;">مع تحيات،<br/>فريق أوج الإبداع لتقنية المعلومات</p>
          </div>
        </div>
      </div>
    `;

    // Configure transporter
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER, //connector
        pass: process.env.EMAIL_PASS,
      },
    });

    // Email options
    const mailOptions = {
      from: "OGG Team <noreply@oogtech.com.sa>",
      to: [process.env.COMPANY_EMAIL1].join(","), // Join email addresses into a comma-separated string
      subject: "رسالة جديدة من موقع أوج الإبداع",
      html: htmlContent,
    };

    // Send the email
    await transporter.sendMail(mailOptions);

    // Return success response
    return NextResponse.json(
      { message: "Email sent successfully." },
      { status: 200 }
    );
  } catch (err) {
    console.error("Error in contact API:", err);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
