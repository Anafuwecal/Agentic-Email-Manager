import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { User, Conversation, Message } from '../types/index.js';

export class SupabaseService {
  public client: SupabaseClient;

  constructor() {
    const supabaseUrl = process.env.SUPABASE_URL!;
    const supabaseKey = process.env.SUPABASE_SERVICE_KEY!;
    
    this.client = createClient(supabaseUrl, supabaseKey, {
      auth: {
        persistSession: false,
      },
      db: {
        schema: 'public',
      },
      global: {
        headers: {
          'x-application-name': 'email-agent',
        },
      },
    });
  }

  // ========== USER OPERATIONS ==========
  
  async createUser(data: {
    email: string;
    name?: string;
    provider: string;
    gmailAccessToken: string;
    gmailRefreshToken: string;
    tokenExpiry: Date;
  }): Promise<User> {
    const { data: user, error } = await this.client
      .from('users')
      .insert({
        email: data.email,
        name: data.name,
        provider: data.provider,
        gmail_access_token: data.gmailAccessToken,
        gmail_refresh_token: data.gmailRefreshToken,
        token_expiry: data.tokenExpiry.toISOString(),
      })
      .select()
      .single();

    if (error) throw new Error(`Failed to create user: ${error.message}`);
    return user as User;
  }

  async getUserByEmail(email: string): Promise<User | null> {
    const { data, error } = await this.client
      .from('users')
      .select('*')
      .eq('email', email)
      .maybeSingle();

    if (error && error.code !== 'PGRST116') {
      throw new Error(`Failed to get user: ${error.message}`);
    }
    
    return data as User | null;
  }

  async getUserById(id: string): Promise<User> {
    try {
      const { data, error } = await this.client
        .from('users')
        .select('*')
        .eq('id', id)
        .maybeSingle();

      if (error) {
        console.error('Supabase error getting user:', error);
        throw new Error(`Failed to get user: ${error.message}`);
      }

      if (!data) {
        console.error('No user found with ID:', id);
        throw new Error(`User not found with ID: ${id}`);
      }

      return data as User;
    } catch (error: any) {
      console.error('getUserById error:', error);
      throw error;
    }
  }

  async updateUserTokens(
    userId: string,
    accessToken: string,
    refreshToken: string,
    tokenExpiry: Date
  ): Promise<void> {
    const { error } = await this.client
      .from('users')
      .update({
        gmail_access_token: accessToken,
        gmail_refresh_token: refreshToken,
        token_expiry: tokenExpiry.toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', userId);

    if (error) throw new Error(`Failed to update tokens: ${error.message}`);
  }

  async getRefreshToken(userId: string): Promise<string> {
    const { data, error } = await this.client
      .from('users')
      .select('gmail_refresh_token')
      .eq('id', userId)
      .single();

    if (error) throw new Error(`Failed to get refresh token: ${error.message}`);
    return data.gmail_refresh_token;
  }

  // ========== CONVERSATION OPERATIONS ==========

  async saveConversation(data: {
    userId: string;
    title: string;
  }): Promise<Conversation> {
    try {
      const { data: conversation, error } = await this.client
        .from('conversations')
        .insert({
          user_id: data.userId,
          title: data.title,
        })
        .select()
        .single();

      if (error) {
        console.error('Supabase saveConversation error:', error);
        throw new Error(`Failed to save conversation: ${error.message}`);
      }
      
      return conversation as Conversation;
    } catch (error: any) {
      console.error('saveConversation error:', error);
      throw error;
    }
  }

  async getConversations(userId: string): Promise<Conversation[]> {
    try {
      const { data, error } = await this.client
        .from('conversations')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(50); // Limit to 50 most recent

      if (error) {
        console.error('Supabase getConversations error:', error);
        return []; // Return empty array instead of throwing
      }
      
      return (data as Conversation[]) || [];
    } catch (error: any) {
      console.error('getConversations error:', error);
      return [];
    }
  }

  async addMessage(
    conversationId: string,
    message: {
      role: 'user' | 'assistant';
      content: string;
      agentName?: string;
      metadata?: any;
    }
  ): Promise<Message> {
    try {
      const { data, error } = await this.client
        .from('messages')
        .insert({
          conversation_id: conversationId,
          role: message.role,
          agent_name: message.agentName,
          content: message.content,
          metadata: message.metadata,
        })
        .select()
        .single();

      if (error) {
        console.error('Supabase addMessage error:', error);
        throw new Error(`Failed to add message: ${error.message}`);
      }
      
      return data as Message;
    } catch (error: any) {
      console.error('addMessage error:', error);
      throw error;
    }
  }

  async getMessages(conversationId: string): Promise<Message[]> {
    try {
      const { data, error } = await this.client
        .from('messages')
        .select('*')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: true })
        .limit(100); // Limit to 100 messages

      if (error) {
        console.error('Supabase getMessages error:', error);
        return [];
      }
      
      return (data as Message[]) || [];
    } catch (error: any) {
      console.error('getMessages error:', error);
      return [];
    }
  }
}