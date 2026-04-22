import { tool } from '@voltagent/core';
import { z } from 'zod';
import { EmailService } from '../services/email.service.js';
import { AgentContext } from '../types/index.js';

export const createGetThreadTool = (context: AgentContext) => {
  return tool({
    name: 'get_thread',
    description: 'Retrieve a full email conversation thread by thread ID',
    parameters: z.object({
      threadId: z.string().describe('Gmail thread ID'),
    }),
    execute: async ({ threadId }) => {
      try {
        const emailService = new EmailService(context.accessToken);
        const result = await emailService.getThread(threadId);

        if (!result.success) {
          return {
            success: false,
            error: result.error,
          };
        }

        return {
          success: true,
          messages: result.data,
          count: result.data?.length || 0,
          message: result.message,
        };
      } catch (error: any) {
        return {
          success: false,
          error: `Failed to get thread: ${error.message}`,
        };
      }
    },
  });
};