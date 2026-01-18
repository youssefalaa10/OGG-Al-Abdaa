---
name: |
  Secure Contact Form API
overview: |
  Enhance the contact form API route with reCAPTCHA v3 verification, rate limiting, input validation/sanitization, and fix the axios bug in ContactUs component. All three form submissions (ContactUs component, contact/page, investment/page) will include reCAPTCHA tokens.
todos: []
---

# Secure Contact Form API Implementation Plan

## Overview

The VPS was flagged due to missing security measures on the contact form API. This plan adds reCAPTCHA v3 verification, rate limiting, and input validation while preserving existing logic.

## Current State Analysis

**API Route**: [`src/app/api/contactus/route.tsx`](src/app/api/contactus/route.tsx)

- No reCAPTCHA verification
- No rate limiting
- Basic input validation only
- Vulnerable to spam/abuse

**Frontend Forms**:

- [`src/components/ContactUs.tsx`](src/components/ContactUs.tsx) - Has axios bug (uses `body` instead of `data`)
- [`src/app/contact/page.tsx`](src/app/contact/page.tsx) - Uses fetch correctly
- [`src/app/investment/page.tsx`](src/app/investment/page.tsx) - Uses axios correctly

**Environment Variables Available**:

- `RECAPTCHA_SECRET_KEY` (server-side)
- `NEXT_PUBLIC_RECAPTCHA_SITE_KEY` (client-side)

## Implementation Steps

### 1. Install Dependencies

Add required packages:

- `react-google-recaptcha-v3` - For reCAPTCHA v3 on client side
- `@types/react-google-recaptcha-v3` - TypeScript types (dev dependency)

Rate limiting will use in-memory Map (suitable for single-instance VPS). Optional: upgrade to `@upstash/ratelimit` + Redis later.

### 2. Create Rate Limiting Utility

**New file**: [`src/lib/rateLimit.ts`](src/lib/rateLimit.ts)

- In-memory rate limiter using Map
- Tracks requests by IP address
- Configurable: 5 requests per 15 minutes per IP (adjustable)
- Cleanup old entries periodically

### 3. Update API Route Security

**File**: [`src/app/api/contactus/route.tsx`](src/app/api/contactus/route.tsx)

**Add**:

1. **Rate limiting check** (before processing)

- Extract IP from `x-forwarded-for` or `x-real-ip` headers
- Check against rate limiter, return 429 if exceeded

2. **reCAPTCHA verification** (before email sending)

- Verify token with Google API using `RECAPTCHA_SECRET_KEY`
- Check `success` and `score >= 0.5` (v3 threshold)
- Return 400 if verification fails

3. **Enhanced input validation**

- Maximum lengths: name (100), email (255), message (2000 chars)
- Email format validation
- HTML/script tag sanitization (basic)
- Field trimming (already done)

4. **Error handling improvements**

- Log failed attempts (reCAPTCHA failures, rate limit hits)
- Generic error messages to prevent information leakage

**Preserve existing logic**:

- Email templates for `oogtech` and `rawaed` sources
- Nodemailer configuration
- CORS headers
- Existing validation flow

### 4. Add reCAPTCHA Provider to Layout

**File**: [`src/app/layout.tsx`](src/app/layout.tsx)

- Wrap app with `GoogleReCaptchaProvider` from `react-google-recaptcha-v3`
- Pass `NEXT_PUBLIC_RECAPTCHA_SITE_KEY` as siteKey

### 5. Update ContactUs Component

**File**: [`src/components/ContactUs.tsx`](src/components/ContactUs.tsx)

**Changes**:

1. **Fix axios.post bug** (line 103-108)

- Change from `axios.post(url, { headers, body })` to `axios.post(url, requestData, { headers })`

2. **Add reCAPTCHA token**

- Import `useGoogleReCaptcha` hook
- Call `executeRecaptcha('contact_form')` on submit
- Include `recaptchaToken` in requestData

3. **Error handling**

- Handle reCAPTCHA-specific errors
- Handle rate limit errors (429 status)

### 6. Update Contact Page

**File**: [`src/app/contact/page.tsx`](src/app/contact/page.tsx)

**Changes**:

1. **Add reCAPTCHA token**

- Import `useGoogleReCaptcha` hook
- Execute on form submit
- Include token in request body

2. **Error handling**

- Handle 429 (rate limit) and reCAPTCHA errors

### 7. Update Investment Page

**File**: [`src/app/investment/page.tsx`](src/app/investment/page.tsx)

**Changes**:

1. **Add reCAPTCHA token**

- Import `useGoogleReCaptcha` hook
- Execute on form submit
- Include token in request body

2. **Error handling**

- Handle 429 and reCAPTCHA errors

## Security Improvements Summary

1. ✅ **reCAPTCHA v3**: All form submissions verified server-side
2. ✅ **Rate Limiting**: 5 requests per 15 minutes per IP (configurable)
3. ✅ **Input Validation**: Length limits, email format, basic sanitization
4. ✅ **Error Handling**: Prevents information leakage
5. ✅ **Logging**: Failed attempts logged for monitoring

## Testing Considerations

After implementation:

- Test form submissions with valid reCAPTCHA tokens
- Test rate limiting by submitting multiple requests quickly
- Test invalid/missing reCAPTCHA tokens (should fail)
- Verify existing email logic still works for both `oogtech` and `rawaed` sources

## Notes

- Rate limiter is in-memory (resets on server restart). For production scaling, consider Redis-based solution.
- reCAPTCHA v3 runs in background (no user interaction required).
- All existing functionality preserved - only security layers added.