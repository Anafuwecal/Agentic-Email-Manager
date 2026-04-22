import { tool } from '@voltagent/core';
import { z } from 'zod';
import { EmailService } from '../services/email.service.js';
import { AgentContext } from '../types/index.js';

export const createFetchEmailsTool = (context: AgentContext) => {
  return tool({
    name: 'fetch_emails',
    description: `
      Search and retrieve emails from Gmail using search queries.
      
      Gmail search operators you can use:
      - from:sender - emails from someone
      - to:recipient - emails to someone
      - subject:keyword - keyword in subject
      - newer_than:1d - from today/yesterday
      - newer_than:7d - from last 7 days
      - newer_than:1m - from last month
      - has:attachment - has attachments
      - is:unread - unread emails only
      - in:inbox - in inbox folder
      - in:sent - in sent folder
      
      Examples:
      - "from:techcrunch newer_than:1d" - emails from TechCrunch yesterday
      - "from:john subject:budget" - emails from John about budget
      - "is:unread newer_than:7d" - unread emails from last week
    `,
    parameters: z.object({
      query: z.string().describe('Gmail search query using search operators'),
      maxResults: z.number().min(1).max(50).default(10).describe('Maximum number of emails to return (1-50)'),
    }),
    execute: async ({ query, maxResults }) => {
      try {
        const emailService = new EmailService(context.accessToken);
        const result = await emailService.searchEmails(query, maxResults);

        if (!result.success) {
          return {
            success: false,
            error: result.error,
          };
        }

        if (!result.data || result.data.length === 0) {
          return {
            success: true,
            emails: [],
            count: 0,
            message: 'No emails found matching your search criteria.',
          };
        }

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
            body: email.body.substring(0, 500), // Limit body length for context
            isRead: email.isRead,
          })),
          count: result.data.length,
          message: result.message,
        };
      } catch (error: any) {
        return {
          success: false,
          error: `Tool execution failed: ${error.message}`,
        };
      }
    },
  });
};