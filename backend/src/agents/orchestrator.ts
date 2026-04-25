import { AgentContext, Email } from '../types/index.js';
import { createManagerAgent } from './manager.agent.js';
import { createFinderAgent } from './finder.agent.js';
import { createSummarizerAgent } from './summarizer.agent.js';
import { createComposerAgent } from './composer.agent.js';
import { ConversationService } from '../services/conversation.service.js';

export class AgentOrchestrator {
  private managerAgent: ReturnType<typeof createManagerAgent>;
  private conversationService: ConversationService;
  private currentConversationId: string | null = null;

  constructor() {
    this.managerAgent = createManagerAgent();
    this.conversationService = new ConversationService();
  }

  async processMessage(userMessage: string, context: AgentContext) {
    try {
      // Save to database in background
      this.saveMessageToDatabase(context.userId, userMessage).catch(err => {
        console.warn('Database save failed (non-critical):', err.message);
      });

      // Get conversational response from manager
      console.log('💬 User said:', userMessage);
      
      const managerResponse = await this.managerAgent.generateText({
        messages: [
          {
            role: 'user',
            content: userMessage,
          }
        ],
      });

      const managerReply = managerResponse.text;
      console.log('🤖 Manager response:', managerReply);

      // Classify what the user wants
      const intent = this.classifyIntent(userMessage);
      console.log('🎯 Intent:', intent);

      // Route to specialists but keep conversational tone
      let finalResponse: string;
      let agentUsed: string;
      let data: any = null;

      switch (intent) {
        case 'FIND':
          const findResult = await this.handleFind(userMessage, context);
          finalResponse = findResult;
          agentUsed = 'Finder';
          break;

        case 'SUMMARIZE':
          const summaryResult = await this.handleSummarize(userMessage, context);
          finalResponse = summaryResult.response;
          data = summaryResult.data;
          agentUsed = 'Summarizer';
          break;

        case 'COMPOSE':
        case 'SEND':
          finalResponse = await this.handleCompose(userMessage, context);
          agentUsed = 'Composer';
          break;

        default:
          // Use manager's conversational response
          finalResponse = managerReply;
          agentUsed = 'Assistant';
      }

      // Save response in background
      this.saveAgentResponseToDatabase(finalResponse, agentUsed, { intent, data }).catch(err => {
        console.warn('Database save failed (non-critical):', err.message);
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
      console.error('❌ Error:', error.message);
      
      // User-friendly error messages
      let errorMsg = "I'm having trouble right now. ";
      
      if (error.message.includes('API')) {
        errorMsg += "The AI service is having issues. Please try again in a moment.";
      } else if (error.message.includes('Gmail')) {
        errorMsg += "I couldn't connect to Gmail. Make sure you're still logged in.";
      } else {
        errorMsg += "Something went wrong. Could you try rephrasing your request?";
      }
      
      return {
        success: false,
        error: errorMsg,
      };
    }
  }

  private async saveMessageToDatabase(userId: string, message: string) {
    if (!this.currentConversationId) {
      const conversation = await this.conversationService.createConversation(userId, message);
      this.currentConversationId = conversation.id;
    }
    await this.conversationService.addUserMessage(this.currentConversationId, message);
  }

  private async saveAgentResponseToDatabase(content: string, agentName: string, metadata: any) {
    if (this.currentConversationId) {
      await this.conversationService.addAgentMessage(
        this.currentConversationId,
        content,
        agentName,
        metadata
      );
    }
  }

  private async handleFind(userMessage: string, context: AgentContext): Promise<string> {
  try {
    console.log(' Finding emails...');
    console.log('User message:', userMessage);
    console.log('Context:', { userId: context.userId, email: context.userEmail });
    
    const finderAgent = createFinderAgent(context);
    
    const result = await finderAgent.generateText({
      messages: [
        {
          role: 'user',
          content: userMessage,
        }
      ],
    });
    
    console.log(' Finder result:', result.text);
    return result.text;
  } catch (error: any) {
    console.error(' Finder error:', error);
    return "I tried to search your emails but ran into an issue. Could you try asking again? For example: 'Show me unread emails from today'";
  }
}

  private async handleSummarize(
    userMessage: string,
    context: AgentContext
  ): Promise<{ response: string; data: Email[] }> {
    try {
      console.log('📝 Getting emails to summarize...');
      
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
          response: "I didn't find any emails to summarize. Try asking for 'unread emails from the last week' or 'recent emails'.",
          data: [],
        };
      }

      console.log(`✅ Found ${emails.length} emails, creating summary...`);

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
    } catch (error: any) {
      console.error('Summarize error:', error);
      return {
        response: "I had trouble summarizing those emails. Could you try asking for a specific time range? Like 'summarize emails from yesterday'",
        data: [],
      };
    }
  }

  private async handleCompose(userMessage: string, context: AgentContext): Promise<string> {
    try {
      console.log('✍️ Composing email...');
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
    } catch (error: any) {
      console.error('Composer error:', error);
      return "I had trouble drafting that email. Could you tell me who you want to email and what you'd like to say?";
    }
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
  const msg = userMessage.toLowerCase();

  // COMPOSE - More comprehensive detection
  if (
    msg.includes('write email') ||
    msg.includes('compose email') ||
    msg.includes('draft email') ||
    msg.includes('send email') ||
    msg.includes('send an email') ||
    msg.includes('email to') ||
    msg.includes('send to') ||
    msg.includes('@') || // Email address detected
    (msg.includes('write') && (msg.includes('email') || msg.includes('message'))) ||
    (msg.includes('send') && (msg.includes('thank') || msg.includes('reply') || msg.includes('message')))
  ) {
    return 'COMPOSE';
  }

  // SUMMARIZE
  if (
    msg.includes('summarize') ||
    msg.includes('summary') ||
    msg.includes('digest') ||
    msg.includes('what did') ||
    msg.includes('what have') ||
    msg.includes('tell me about')
  ) {
    return 'SUMMARIZE';
  }

  // FIND
  if (
    msg.includes('find') ||
    msg.includes('search') ||
    msg.includes('show') ||
    msg.includes('get') ||
    msg.includes('unread') ||
    msg.includes('emails from') ||
    msg.includes('haven\'t opened') ||
    msg.includes('unopened')
  ) {
    return 'FIND';
  }

  return 'OTHER';
}
  resetConversation() {
    this.currentConversationId = null;
  }
}