import { AgentContext, Email } from '../types/index.js';
import { createManagerAgent } from './manager.agent.js';
import { createFinderAgent } from './finder.agent.js';
import { createSummarizerAgent } from './summarizer.agent.js';
import { createComposerAgent } from './composer.agent.js';

export class AgentOrchestrator {
  private managerAgent: ReturnType<typeof createManagerAgent>;

  constructor() {
    this.managerAgent = createManagerAgent();
  }

  async processMessage(userMessage: string, context: AgentContext) {
    try {
      // Step 1: Manager analyzes the request
      const managerResponse = await this.managerAgent.generateText({
        prompt: userMessage,
      });

      const managerPlan = managerResponse.text;
      console.log('Manager Plan:', managerPlan);

      // Step 2: Classify intent
      const intent = this.classifyIntent(userMessage, managerPlan);
      console.log('Classified Intent:', intent);

      // Step 3: Route to appropriate specialist(s)
      let finalResponse: string;
      let agentUsed: string;
      let data: any = null;

      switch (intent) {
        case 'FIND':
          finalResponse = await this.handleFind(userMessage, context);
          agentUsed = 'Finder';
          break;

        case 'SUMMARIZE':
          const summaryResult = await this.handleSummarize(userMessage, context);
          finalResponse = summaryResult.response;
          data = summaryResult.data;
          agentUsed = 'Finder + Summarizer';
          break;

        case 'COMPOSE':
        case 'SEND':
          finalResponse = await this.handleCompose(userMessage, context);
          agentUsed = 'Composer';
          break;

        default:
          finalResponse = managerPlan;
          agentUsed = 'Manager';
      }

      return {
        success: true,
        response: {
          content: finalResponse,
          agentUsed,
          data,
        },
      };
    } catch (error: any) {
      console.error('Orchestrator error:', error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  private async handleFind(userMessage: string, context: AgentContext): Promise<string> {
    const finderAgent = createFinderAgent(context);
    const result = await finderAgent.generateText({
      prompt: userMessage,
    });
    return result.text;
  }

  private async handleSummarize(
    userMessage: string,
    context: AgentContext
  ): Promise<{ response: string; data: Email[] }> {
    // Step 1: Use Finder to get emails
    const finderAgent = createFinderAgent(context);
    const finderResult = await finderAgent.generateText({
      prompt: userMessage,
    });

    // Extract emails from the finder's tool calls
    const emails = this.extractEmailsFromResponse(finderResult);

    if (!emails || emails.length === 0) {
      return {
        response: 'No emails found to summarize.',
        data: [],
      };
    }

    // Step 2: Use Summarizer to summarize
    const summarizerAgent = createSummarizerAgent();
    
    const emailsText = emails
      .map((email, i) => 
        `Email ${i + 1}:\nSubject: ${email.subject}\nFrom: ${email.from}\nDate: ${email.date}\nContent: ${email.body}\n---`
      )
      .join('\n\n');

    const summaryResult = await summarizerAgent.generateText({
      prompt: `Please summarize these ${emails.length} emails:\n\n${emailsText}`,
    });

    return {
      response: summaryResult.text,
      data: emails,
    };
  }

  private async handleCompose(userMessage: string, context: AgentContext): Promise<string> {
    const composerAgent = createComposerAgent(context);
    const result = await composerAgent.generateText({
      prompt: userMessage,
    });
    return result.text;
  }

  private extractEmailsFromResponse(result: any): Email[] {
    // Extract emails from tool call results
    const emails: Email[] = [];

    if (result.toolCalls && result.toolCalls.length > 0) {
      for (const toolCall of result.toolCalls) {
        if (toolCall.toolName === 'fetch_emails' && toolCall.result?.emails) {
          emails.push(...toolCall.result.emails);
        }
      }
    }

    return emails;
  }

  private classifyIntent(userMessage: string, managerPlan: string): string {
    const message = userMessage.toLowerCase();
    const plan = managerPlan.toLowerCase();

    // SUMMARIZE
    if (
      message.includes('summarize') ||
      message.includes('summary') ||
      message.includes('what did') ||
      message.includes('tell me about') ||
      plan.includes('summarize')
    ) {
      return 'SUMMARIZE';
    }

    // COMPOSE
    if (
      message.includes('compose') ||
      message.includes('write') ||
      message.includes('draft') ||
      message.includes('create email') ||
      plan.includes('compose')
    ) {
      return 'COMPOSE';
    }

    // SEND
    if (
      message.includes('send email') ||
      message.includes('send message') ||
      (message.includes('send') && message.includes('to'))
    ) {
      return 'SEND';
    }

    // FIND
    if (
      message.includes('find') ||
      message.includes('search') ||
      message.includes('look for') ||
      message.includes('show me') ||
      plan.includes('search')
    ) {
      return 'FIND';
    }

    return 'OTHER';
  }
}