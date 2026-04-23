import { SupabaseService } from './supabase.service.js';

export class ConversationService {
  private supabase: SupabaseService;

  constructor() {
    this.supabase = new SupabaseService();
  }

  async createConversation(userId: string, firstMessage: string) {
    // Create title from first message (max 50 chars)
    const title = firstMessage.length > 50 
      ? firstMessage.substring(0, 47) + '...'
      : firstMessage;

    return await this.supabase.saveConversation({
      userId,
      title,
    });
  }

  async addUserMessage(conversationId: string, content: string) {
    return await this.supabase.addMessage(conversationId, {
      role: 'user',
      content,
    });
  }

  async addAgentMessage(
    conversationId: string, 
    content: string, 
    agentName: string,
    metadata?: any
  ) {
    return await this.supabase.addMessage(conversationId, {
      role: 'assistant',
      content,
      agentName,
      metadata,
    });
  }

  async getConversationHistory(userId: string) {
    return await this.supabase.getConversations(userId);
  }

  async getConversationMessages(conversationId: string) {
    return await this.supabase.getMessages(conversationId);
  }
}