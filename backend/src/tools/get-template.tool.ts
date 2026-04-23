import { tool } from '@voltagent/core';
import { z } from 'zod';
import { getTemplate, fillTemplate, listTemplates } from '../templates/email-templates.js';

export const createGetTemplateTool = () => {
  return tool({
    name: 'get_email_template',
    description: `
      Get a pre-built email template for common scenarios.
      
      Available templates:
      ${listTemplates()}
      
      Returns a template with variables that can be filled in.
    `,
    parameters: z.object({
      templateName: z.string().describe('Name of the template (e.g., meeting_request, follow_up, thank_you)'),
      variables: z.record(z.string()).optional().describe('Variables to fill in the template'),
    }),
    execute: async ({ templateName, variables }) => {
      try {
        const template = getTemplate(templateName);
        
        if (!template) {
          return {
            success: false,
            error: `Template "${templateName}" not found. Available templates:\n${listTemplates()}`,
          };
        }

        if (variables) {
          const filled = fillTemplate(template, variables);
          return {
            success: true,
            template: filled,
            message: `Template "${template.name}" filled and ready to use`,
          };
        }

        return {
          success: true,
          template: {
            name: template.name,
            description: template.description,
            subject: template.subject,
            body: template.body,
            requiredVariables: template.variables,
          },
          message: `Template "${template.name}" retrieved. Fill in the variables: ${template.variables.join(', ')}`,
        };
      } catch (error: any) {
        return {
          success: false,
          error: `Failed to get template: ${error.message}`,
        };
      }
    },
  });
};