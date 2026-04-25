import { tool } from '@voltagent/core';
import { z } from 'zod';
import { EmailService } from '../services/email.service.js';
import { AgentContext } from '../types/index.js';

export const createFetchEmailsTool = (context: AgentContext) => {
  return tool({
    name: 'fetch_emails',
    description: `
      Search Gmail inbox for emails.
      
      Common search queries:
      - "is:unread" - unread emails only
      - "newer_than:1d" - emails from last 24 hours
      - "newer_than:7d" - emails from last week
      - "from:sender@email.com" - from specific sender
      - "subject:keyword" - with keyword in subject
      - "is:unread newer_than:1d" - unread emails from today
      
      You can combine queries with spaces.
      
      If no specific query needed, use empty string "" to get recent emails.
    `,
    parameters: z.object({
      query: z.string().describe('Gmail search query. Use "" for all recent emails, or specific queries like "is:unread newer_than:1d"'),
      maxResults: z.number().min(1).max(50).default(10).describe('How many emails to return (1-50, default 10)'),
    }),
    execute: async ({ query, maxResults }) => {
      try {
        console.log(`🔍 Searching Gmail with query: "${query}" (max ${maxResults} results)`);
        
        const emailService = new EmailService(context.accessToken);
        
        // If empty query, get recent emails
        const searchQuery = query.trim() || 'newer_than:7d';
        console.log(`📧 Using search query: "${searchQuery}"`);
        
        const result = await emailService.searchEmails(searchQuery, maxResults);

        if (!result.success) {
          console.error('❌ Gmail search failed:', result.error);
          return {
            success: false,
            error: result.error,
          };
        }

        if (!result.data || result.data.length === 0) {
          console.log('⚠️ No emails found');
          return {
            success: true,
            emails: [],
            count: 0,
            message: `I searched Gmail with "${searchQuery}" but didn't find any emails. Try:\n• Checking if you have emails matching that criteria\n• Using a broader search like "newer_than:7d"\n• Trying "is:unread" to see unread emails`,
          };
        }

        console.log(`✅ Found ${result.data.length} emails`);

        return {
          success: true,
          emails: result.data.map(email => ({
            id: email.id,
            threadId: email.threadId,
            subject: email.subject,
            from: email.from,
            to: email.to,
            date: email.date,
            snippet: email.snippet,
            body: email.body.substring(0, 500),
            isRead: email.isRead,
          })),
          count: result.data.length,
          message: `Found ${result.data.length} email(s)`,
        };
      } catch (error: any) {
        console.error('❌ fetch_emails tool error:', error);
        return {
          success: false,
          error: `Gmail search failed: ${error.message}`,
        };
      }
    },
  });
};