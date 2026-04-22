import 'dotenv/config';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { google } from 'googleapis';
import jwt from 'jsonwebtoken';
import { SupabaseService } from './services/supabase.service.js';
import { AgentOrchestrator } from './agents/orchestrator.js';
import { authMiddleware } from './middleware/auth.middleware.js';

const app = new Hono();

// Middleware
app.use('*', logger());
app.use('*', cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
}));

// Services
const supabaseService = new SupabaseService();
const orchestrator = new AgentOrchestrator();

// OAuth2 Client
const oauth2Client = new google.auth.OAuth2(
  process.env.GMAIL_CLIENT_ID,
  process.env.GMAIL_CLIENT_SECRET,
  process.env.GMAIL_REDIRECT_URI
);

// ========== ROUTES ==========

// Health check
app.get('/health', (c) => {
  return c.json({
    status: 'ok',
    agents: ['Manager', 'Finder', 'Summarizer', 'Composer'],
    timestamp: new Date().toISOString(),
  });
});

// Initiate Google OAuth
app.get('/auth/google', (c) => {
  const scopes = [
    'https://www.googleapis.com/auth/gmail.readonly',
    'https://www.googleapis.com/auth/gmail.send',
    'https://www.googleapis.com/auth/gmail.modify',
    'https://www.googleapis.com/auth/userinfo.email',
    'https://www.googleapis.com/auth/userinfo.profile',
  ];

  const authUrl = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: scopes,
    prompt: 'consent', // Force consent screen to get refresh token
  });

  return c.redirect(authUrl);
});

// OAuth callback
app.get('/auth/callback', async (c) => {
  const code = c.req.query('code');

  if (!code) {
    return c.json({ error: 'No authorization code provided' }, 400);
  }

  try {
    // Exchange code for tokens
    const { tokens } = await oauth2Client.getToken(code);
    oauth2Client.setCredentials(tokens);

    // Get user info
    const oauth2 = google.oauth2({ version: 'v2', auth: oauth2Client });
    const userInfo = await oauth2.userinfo.get();

    const email = userInfo.data.email!;
    const name = userInfo.data.name || '';

    // Calculate token expiry
    const expiryDate = new Date();
    expiryDate.setSeconds(expiryDate.getSeconds() + (tokens.expiry_date || 3600));

    // Check if user exists
    let user = await supabaseService.getUserByEmail(email);

    if (!user) {
      // Create new user
      user = await supabaseService.createUser({
        email,
        name,
        provider: 'google',
        gmailAccessToken: tokens.access_token!,
        gmailRefreshToken: tokens.refresh_token!,
        tokenExpiry: expiryDate,
      });
    } else {
      // Update existing user's tokens
      await supabaseService.updateUserTokens(
        user.id,
        tokens.access_token!,
        tokens.refresh_token!,
        expiryDate
      );
    }

    // Generate JWT
    const jwtToken = jwt.sign(
      { userId: user.id, email: user.email },
      process.env.JWT_SECRET!,
      { expiresIn: '7d' }
    );

    // Redirect to frontend with token
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const redirectUrl = `${frontendUrl}/chat?token=${jwtToken}&email=${encodeURIComponent(email)}&id=${user.id}&name=${encodeURIComponent(name)}`;

    return c.redirect(redirectUrl);
  } catch (error: any) {
    console.error('OAuth callback error:', error);
    return c.json({ error: 'Authentication failed', details: error.message }, 500);
  }
});

// Chat endpoint (protected)
app.post('/api/agent/chat', authMiddleware, async (c) => {
  try {
    const body = await c.req.json();
    const { message } = body;

    if (!message) {
      return c.json({ error: 'Message is required' }, 400);
    }

    const userId = c.get('userId');
    const userEmail = c.get('userEmail');

    // Get user's Gmail tokens
    const user = await supabaseService.getUserById(userId);

    if (!user.gmail_access_token) {
      return c.json({ error: 'Gmail not connected' }, 403);
    }

    // Create agent context
    const agentContext = {
      userId: user.id,
      userEmail: user.email,
      accessToken: user.gmail_access_token,
      refreshToken: user.gmail_refresh_token,
    };

    // Process message with orchestrator
    const result = await orchestrator.processMessage(message, agentContext);

    return c.json(result);
  } catch (error: any) {
    console.error('Chat endpoint error:', error);
    return c.json({ error: 'Internal server error', details: error.message }, 500);
  }
});

// Start server
const port = parseInt(process.env.PORT || '3141');

console.log(`🚀 Server starting on http://localhost:${port}`);
console.log(`📧 OAuth callback: ${process.env.GMAIL_REDIRECT_URI}`);
console.log(`🌐 Frontend URL: ${process.env.FRONTEND_URL}`);

export default {
  port,
  fetch: app.fetch,
};