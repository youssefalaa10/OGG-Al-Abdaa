// * Run with: node test-sendgrid.js
//  * 
//  * Make sure your .env file has:
//  * - SEND_GRID_API_KEY
//  * - SENDGRID_FROM_EMAIL
//  * - COMPANY_EMAIL1
//  */

import sgMail from '@sendgrid/mail';
import { readFileSync } from 'fs';
import { join } from 'path';

// Simple .env parser
function loadEnv() {
  try {
    const envFile = readFileSync(join(process.cwd(), '.env'), 'utf-8');
    const envVars = {};
    envFile.split('\n').forEach(line => {
      const trimmed = line.trim();
      if (trimmed && !trimmed.startsWith('#')) {
        const [key, ...valueParts] = trimmed.split('=');
        if (key && valueParts.length > 0) {
          envVars[key.trim()] = valueParts.join('=').trim();
        }
      }
    });
    return envVars;
  } catch (error) {
    console.warn('Could not read .env file, using process.env instead');
    return {};
  }
}

// Load environment variables
const envVars = loadEnv();
Object.keys(envVars).forEach(key => {
  if (!process.env[key]) {
    process.env[key] = envVars[key];
  }
});
