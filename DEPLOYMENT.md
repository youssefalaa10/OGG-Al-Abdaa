# Deployment Guide

## Build Status ✅

Your Next.js application has been successfully built with the following configuration:

- **Output**: Standalone (optimized for deployment)
- **Build Location**: `.next/standalone/`
- **Total Pages**: 10 pages generated
- **Build Time**: ~3 seconds

## Deployment Options

### 1. Vercel (Recommended)

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel --prod
```

### 2. Docker Deployment

```dockerfile
FROM node:18-alpine AS base

# Install dependencies only when needed
FROM base AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

# Install dependencies based on the preferred package manager
COPY package.json package-lock.json* ./
RUN npm ci

# Rebuild the source code only when needed
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Next.js collects completely anonymous telemetry data about general usage.
# Learn more here: https://nextjs.org/telemetry
# Uncomment the following line in case you want to disable telemetry during the build.
ENV NEXT_TELEMETRY_DISABLED 1

RUN npm run build

# Production image, copy all the files and run next
FROM base AS runner
WORKDIR /app

ENV NODE_ENV production
ENV NEXT_TELEMETRY_DISABLED 1

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public

# Set the correct permission for prerender cache
RUN mkdir .next
RUN chown nextjs:nodejs .next

# Automatically leverage output traces to reduce image size
# https://nextjs.org/docs/advanced-features/output-file-tracing
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

ENV PORT 3000
ENV HOSTNAME "0.0.0.0"

CMD ["node", "server.js"]
```

### 3. Railway Deployment

1. Connect your GitHub repository to Railway
2. Railway will automatically detect Next.js and deploy
3. Set environment variables in Railway dashboard

### 4. Netlify Deployment

1. Connect your GitHub repository to Netlify
2. Set build command: `npm run build`
3. Set publish directory: `.next`

### 5. Manual Server Deployment

```bash
# Copy the standalone build to your server
scp -r .next/standalone/* user@your-server:/path/to/app/

# On your server
cd /path/to/app
npm install --production
node server.js
```

## Environment Variables

Make sure to set these environment variables in your deployment platform:

- `NODE_ENV=production`
- Any API keys or configuration values your app needs

## Build Information

- **Framework**: Next.js 15.3.5
- **React**: 18.3.1
- **TypeScript**: Enabled
- **Tailwind CSS**: Configured
- **Static Pages**: 9 pages
- **API Routes**: 1 route (`/api/contactus`)

## Performance

- **First Load JS**: 101 kB (shared)
- **Largest Page**: Investment page (175 kB)
- **Optimization**: Automatic code splitting and static generation

## Next Steps

1. Choose your deployment platform
2. Set up environment variables
3. Configure custom domain (if needed)
4. Set up monitoring and analytics
