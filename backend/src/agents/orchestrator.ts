import { AgentContext, Email } from '../types/index.js';
import { createFinderAgent } from './finder.agent.js';
import { createSummarizerAgent } from './summarizer.agent.js';
import { createComposerAgent } from './composer.agent.js';
import { ConversationService } from '../services/conversation.service.js';

export class AgentOrchestrator {
  private conversationService: ConversationService;
  private currentConversationId: string | null = null;

  constructor() {
    this.conversationService = new ConversationService();
  }

  async processMessage(userMessage: string, context: AgentContext) {
    try {
      // Save to database in background (non-blocking)
      this.saveMessageToDatabase(context.userId, userMessage).catch(err => {
        console.error('⚠️ Failed to save to database (non-critical):', err.message);
      });

      // Direct intent classification
      const intent = this.classifyIntent(userMessage);
      console.log('Classified Intent:', intent);

      // Route to appropriate specialist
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
          finalResponse = "I can help you with:\n\n• Finding emails: 'find emails from...'\n• Summarizing: 'summarize emails about...'\n• Composing: 'write an email to...'\n\nWhat would you like to do?";
          agentUsed = 'System';
      }

      // Save agent response in background (non-blocking)
      this.saveAgentResponseToDatabase(finalResponse, agentUsed, { intent, data }).catch(err => {
        console.error('⚠️ Failed to save agent response (non-critical):', err.message);
      });

      return {
        success: true,
        response: {
          content: finalResponse,
          agentUsed,
          data,
        },
      };
    } catch (error: any) {
      console.error('❌ Orchestrator error:', error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  // Background database saving methods (non-blocking)
  private async saveMessageToDatabase(userId: string, message: string) {
    try {
      if (!this.currentConversationId) {
        const conversation = await this.conversationService.createConversation(userId, message);
        this.currentConversationId = conversation.id;
        console.log('💾 Conversation created:', conversation.id);
      }

      await this.conversationService.addUserMessage(this.currentConversationId, message);
      console.log('💾 User message saved');
    } catch (error: any) {
      console.error('Database save error:', error.message);
      throw error;
    }
  }

  private async saveAgentResponseToDatabase(content: string, agentName: string, metadata: any) {
    try {
      if (this.currentConversationId) {
        await this.conversationService.addAgentMessage(
          this.currentConversationId,
          content,
          agentName,
          metadata
        );
        console.log('💾 Agent response saved');
      }
    } catch (error: any) {
      console.error('Database save error:', error.message);
      throw error;
    }
  }

  private async handleFind(userMessage: string, context: AgentContext): Promise<string> {
    console.log('🔍 Calling Finder agent...');
    const finderAgent = createFinderAgent(context);
    const result = await finderAgent.generateText({
      messages: [
        {
          role: 'user',
          content: userMessage,
        }
      ],
    });
    return result.text;
  }

  private async handleSummarize(
    userMessage: string,
    context: AgentContext
  ): Promise<{ response: string; data: Email[] }> {
    console.log('📝 Handling summarize request...');
    
    const finderAgent = createFinderAgent(context);
    const finderResult = await finderAgent.generateText({
      messages: [
        {
          role: 'user',
          content: userMessage,
        }
      ],
    });

    const emails = this.extractEmailsFromResponse(finderResult);

    if (!emails || emails.length === 0) {
      return {
        response: 'No emails found to summarize.',
        data: [],
      };
    }

    const summarizerAgent = createSummarizerAgent();
    
    const emailsText = emails
      .map((email, i) => 
        `Email ${i + 1}:\nSubject: ${email.subject}\nFrom: ${email.from}\nDate: ${email.date}\nContent: ${email.body}\n---`
      )
      .join('\n\n');

    const summaryResult = await summarizerAgent.generateText({
      messages: [
        {
          role: 'user',
          content: `Please summarize these ${emails.length} emails:\n\n${emailsText}`,
        }
      ],
    });

    return {
      response: summaryResult.text,
      data: emails,
    };
  }

  private async handleCompose(userMessage: string, context: AgentContext): Promise<string> {
    console.log('✍️ Calling Composer agent...');
    const composerAgent = createComposerAgent(context);
    const result = await composerAgent.generateText({
      messages: [
        {
          role: 'user',
          content: userMessage,
        }
      ],
    });
    return result.text;
  }

  private extractEmailsFromResponse(result: any): Email[] {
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

  private classifyIntent(userMessage: string): string {
    const message = userMessage.toLowerCase();

    // SUMMARIZE
    if (
      message.includes('summarize') ||
      message.includes('summary') ||
      message.includes('what did') ||
      message.includes('tell me about') ||
      message.includes('digest')
    ) {
      return 'SUMMARIZE';
    }

    // COMPOSE
    if (
      message.includes('compose') ||
      message.includes('write') ||
      message.includes('draft') ||
      message.includes('create email')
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
      message.includes('get') ||
      message.includes('unread')
    ) {
      return 'FIND';
    }

    return 'OTHER';
  }

  resetConversation() {
    this.currentConversationId = null;
  }
}