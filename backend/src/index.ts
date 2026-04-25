import 'dotenv/config';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { google } from 'googleapis';
import jwt from 'jsonwebtoken';
import { EmailService } from './services/email.service.js';
import { SupabaseService } from './services/supabase.service.js';
import { AgentOrchestrator } from './agents/orchestrator.js';
import { ConversationService } from './services/conversation.service.js';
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

// Test Gmail endpoint (for debugging)
app.get('/test/gmail', authMiddleware, async (c) => {
  try {
    const userId = c.get('userId');
    const user = await supabaseService.getUserById(userId);
    
    if (!user.gmail_access_token) {
      return c.json({ error: 'No Gmail token' }, 403);
    }
    
    const emailService = new EmailService(user.gmail_access_token);
    
    // Test 1: Get recent emails (no filter)
    const recentTest = await emailService.searchEmails('', 5);
    
    // Test 2: Get unread emails
    const unreadTest = await emailService.searchEmails('is:unread', 5);
    
    // Test 3: Get emails from today
    const todayTest = await emailService.searchEmails('newer_than:1d', 5);
    
    return c.json({
      success: true,
      tests: {
        recent: {
          count: recentTest.data?.length || 0,
          success: recentTest.success,
          error: recentTest.error,
        },
        unread: {
          count: unreadTest.data?.length || 0,
          success: unreadTest.success,
          error: unreadTest.error,
        },
        today: {
          count: todayTest.data?.length || 0,
          success: todayTest.success,
          error: todayTest.error,
        },
      },
    });
  } catch (error: any) {
    return c.json({ error: error.message }, 500);
  }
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
// OAuth callback
app.get('/auth/callback', async (c) => {
  const code = c.req.query('code');

  if (!code) {
    return c.json({ error: 'No authorization code provided' }, 400);
  }

  try {
    console.log('OAuth callback received');
    
    // Exchange code for tokens
    const { tokens } = await oauth2Client.getToken(code);
    oauth2Client.setCredentials(tokens);

    // Get user info
    const oauth2 = google.oauth2({ version: 'v2', auth: oauth2Client });
    const userInfo = await oauth2.userinfo.get();

    const email = userInfo.data.email!;
    const name = userInfo.data.name || '';

    console.log('User authenticated:', email);

    // Calculate token expiry - FIXED
    let expiryDate: Date;
    if (tokens.expiry_date) {
      // tokens.expiry_date is already a timestamp in milliseconds
      expiryDate = new Date(tokens.expiry_date);
    } else {
      // Default to 1 hour from now if not provided
      expiryDate = new Date();
      expiryDate.setHours(expiryDate.getHours() + 1);
    }

    console.log('Token expires at:', expiryDate.toISOString());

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
      console.log('New user created:', user.id);
    } else {
      // Update existing user's tokens
      await supabaseService.updateUserTokens(
        user.id,
        tokens.access_token!,
        tokens.refresh_token!,
        expiryDate
      );
      console.log('User tokens updated:', user.id);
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

    console.log('Authentication successful, redirecting to frontend');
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

    console.log('Chat request from user:', { userId, userEmail });

    // Get user's Gmail tokens
    let user;
    try {
      user = await supabaseService.getUserById(userId);
      console.log('User found:', user.email);
    } catch (error: any) {
      console.error('Failed to get user from database:', error.message);
      console.error('User ID from JWT:', userId);
      
      // Check if user exists by email instead
      try {
        console.log('Trying to find user by email:', userEmail);
        user = await supabaseService.getUserByEmail(userEmail);
        
        if (!user) {
          return c.json({ 
            error: 'User not found. Please logout and login again.',
            details: 'Your session may have expired or been deleted.'
          }, 404);
        }
        
        console.log('User found by email:', user.id);
      } catch (emailError: any) {
        console.error('Also failed to find user by email:', emailError.message);
        return c.json({ 
          error: 'User not found. Please logout and login again.',
          details: 'Database error: User does not exist.'
        }, 404);
      }
    }

    if (!user.gmail_access_token) {
      console.error('User has no Gmail token');
      return c.json({ 
        error: 'Gmail not connected. Please logout and login again.',
        details: 'No access token found for this user.'
      }, 403);
    }

    // Create agent context
    const agentContext = {
      userId: user.id,
      userEmail: user.email,
      accessToken: user.gmail_access_token,
      refreshToken: user.gmail_refresh_token,
    };

    console.log('Processing message with orchestrator...');

    // Process message with orchestrator
    const result = await orchestrator.processMessage(message, agentContext);

    console.log('Message processed successfully');

    return c.json(result);
  } catch (error: any) {
    console.error('Chat endpoint error:', error);
    return c.json({ 
      error: 'Internal server error', 
      details: error.message 
    }, 500);
  }
});

// Get conversation history (protected)
app.get('/api/conversations', authMiddleware, async (c) => {
  try {
    const userId = c.get('userId');
    const conversationService = new ConversationService();
    
    const conversations = await conversationService.getConversationHistory(userId);
    
    return c.json({
      success: true,
      conversations,
    });
  } catch (error: any) {
    console.error('Get conversations error:', error);
    return c.json({ error: 'Failed to get conversations' }, 500);
  }
});

// Get specific conversation messages (protected)
app.get('/api/conversations/:id/messages', authMiddleware, async (c) => {
  try {
    const conversationId = c.req.param('id');
    const conversationService = new ConversationService();
    
    const messages = await conversationService.getConversationMessages(conversationId);
    
    return c.json({
      success: true,
      messages,
    });
  } catch (error: any) {
    console.error('Get messages error:', error);
    return c.json({ error: 'Failed to get messages' }, 500);
  }
});


// Start server
const port = parseInt(process.env.PORT || '3141');

console.log(`Server starting on http://localhost:${port}`);
console.log(`OAuth callback: ${process.env.GMAIL_REDIRECT_URI}`);
console.log(`Frontend URL: ${process.env.FRONTEND_URL}`);

// For Hono with Node.js
import { serve } from '@hono/node-server';

serve({
  fetch: app.fetch,
  port,
}, (info) => {
  console.log(`Server is running on http://localhost:${info.port}`);
});