/**
 * Type definitions for the Contact API
 */

export interface ContactFormRequest {
    name: string;
    email: string;
    phone?: string;
    service?: string;
    message: string;
    source: "oogtech" | "rawaed";
    recaptchaToken: string;
}

export interface ContactFormResponse {
    message: string;
    emailId?: string;
}

export interface ContactFormError {
    error: string;
}

export interface RateLimitEntry {
    count: number;
    resetTime: number;
}

export interface RecaptchaVerifyResponse {
    success: boolean;
    score?: number;
    action?: string;
    challenge_ts?: string;
    hostname?: string;
    "error-codes"?: string[];
}

export interface EmailTemplate {
    subject: string;
    html: string;
}

export type ContactSource = "oogtech" | "rawaed";

export const CONTACT_SOURCES = ["oogtech", "rawaed"] as const;

export const RATE_LIMIT_CONFIG = {
    WINDOW_MS: 60 * 1000, // 1 minute
    MAX_REQUESTS: 3,
} as const;

export const RECAPTCHA_CONFIG = {
    MIN_SCORE: 0.5,
    VERIFY_URL: "https://www.google.com/recaptcha/api/siteverify",
} as const;
