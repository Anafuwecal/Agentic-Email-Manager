import { tool } from '@voltagent/core';
import { z } from 'zod';
import { EmailService } from '../services/email.service.js';
import { AgentContext } from '../types/index.js';

export const createSendEmailTool = (context: AgentContext) => {
  return tool({
    name: 'send_email',
    description: `
      Send an email via Gmail. 
      
      IMPORTANT: This should ONLY be called after the user has explicitly confirmed 
      they want to send the email. Never send without user confirmation.
      
      Confirmation phrases include: "send it", "yes send", "send that", "looks good send", etc.
    `,
    parameters: z.object({
      to: z.string().email().describe('Recipient email address'),
      subject: z.string().describe('Email subject line'),
      body: z.string().describe('Email body content (can include HTML)'),
    }),
    execute: async ({ to, subject, body }) => {
      try {
        const emailService = new EmailService(context.accessToken);
        const result = await emailService.sendEmail(to, subject, body);

        if (!result.success) {
          return {
            success: false,
            error: result.error,
          };
        }

        return {
          success: true,
          messageId: result.data?.messageId,
          message: `✅ Email sent successfully to ${to}`,
        };
      } catch (error: any) {
        return {
          success: false,
          error: `Failed to send email: ${error.message}`,
        };
      }
    },
  });
};