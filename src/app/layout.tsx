import type { Metadata } from "next";
import { Cairo } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import RecaptchaProvider from "@/components/RecaptchaProvider";

const cairo = Cairo({
  subsets: ["arabic"],
  weight: ["300", "400", "500", "600", "700", "800"],
  variable: "--font-cairo",
});

export const metadata: Metadata = {
  title: "OGG - أوج الإبداع لتقنية المعلومات | حلول تقنية متطورة",
  description:
    "شركة أوج الإبداع لتقنية المعلومات - شركة رائدة في مجال التقنية بالمملكة العربية السعودية، نقدم حلول رقمية متطورة للأفراد والشركات",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/logo.png", sizes: "32x32", type: "image/png" },
      { url: "/logo.png", sizes: "16x16", type: "image/png" },
    ],
    apple: "/logo.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl" className={cairo.variable}>
      <body className="font-cairo antialiased">
        <RecaptchaProvider>
          <div className="min-h-screen bg-white">
            <Header />
            <main>{children}</main>
            <Footer />
          </div>
        </RecaptchaProvider>
      </body>
    </html>
  );
}
