// User-related types
export interface User {
  id: string;
  email: string;
  name?: string;
  provider: string;
  gmail_access_token?: string;
  gmail_refresh_token?: string;
  token_expiry?: Date;
  created_at: Date;
  updated_at: Date;
}

// Email types
export interface Email {
  id: string;
  threadId: string;
  subject: string;
  from: string;
  to: string;
  date: string;
  snippet: string;
  body: string;
  labels: string[];
  isRead: boolean;
}

// Agent context
export interface AgentContext {
  userId: string;
  userEmail: string;
  accessToken: string;
  refreshToken?: string;
}

// Message types
export interface Message {
  id: string;
  conversation_id: string;
  role: 'user' | 'assistant';
  agent_name?: string;
  content: string;
  metadata?: any;
  created_at: Date;
}

// Conversation types
export interface Conversation {
  id: string;
  user_id: string;
  title: string;
  created_at: Date;
  updated_at: Date;
}

// API Response types
export interface AgentResponse {
  success: boolean;
  response?: {
    content: string;
    agentUsed: string;
    data?: any;
  };
  error?: string;
}

// Tool result types
export interface ToolResult<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}