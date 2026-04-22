import { google, gmail_v1 } from 'googleapis';
import { Email, ToolResult } from '../types/index.js';

export class EmailService {
  private gmail: gmail_v1.Gmail;

  constructor(accessToken: string) {
    const oauth2Client = new google.auth.OAuth2();
    oauth2Client.setCredentials({ access_token: accessToken });
    
    this.gmail = google.gmail({ version: 'v1', auth: oauth2Client });
  }

  // ========== SEARCH & RETRIEVE ==========

  async searchEmails(query: string, maxResults: number = 10): Promise<ToolResult<Email[]>> {
    try {
      // Search for messages
      const response = await this.gmail.users.messages.list({
        userId: 'me',
        q: query,
        maxResults: Math.min(maxResults, 50),
      });

      if (!response.data.messages || response.data.messages.length === 0) {
        return {
          success: true,
          data: [],
          message: 'No emails found matching your search.',
        };
      }

      // Fetch full details for each message
      const emails: Email[] = [];
      for (const message of response.data.messages) {
        const email = await this.getEmail(message.id!);
        if (email.success && email.data) {
          emails.push(email.data);
        }
      }

      return {
        success: true,
        data: emails,
        message: `Found ${emails.length} email(s)`,
      };
    } catch (error: any) {
      return {
        success: false,
        error: `Failed to search emails: ${error.message}`,
      };
    }
  }

  async getEmail(messageId: string): Promise<ToolResult<Email>> {
    try {
      const response = await this.gmail.users.messages.get({
        userId: 'me',
        id: messageId,
        format: 'full',
      });

      const email = this.parseEmail(response.data);
      
      return {
        success: true,
        data: email,
      };
    } catch (error: any) {
      return {
        success: false,
        error: `Failed to get email: ${error.message}`,
      };
    }
  }

  async getThread(threadId: string): Promise<ToolResult<Email[]>> {
    try {
      const response = await this.gmail.users.threads.get({
        userId: 'me',
        id: threadId,
        format: 'full',
      });

      const emails = response.data.messages?.map(msg => this.parseEmail(msg)) || [];

      return {
        success: true,
        data: emails,
        message: `Retrieved thread with ${emails.length} message(s)`,
      };
    } catch (error: any) {
      return {
        success: false,
        error: `Failed to get thread: ${error.message}`,
      };
    }
  }

  // ========== SEND EMAIL ==========

  async sendEmail(to: string, subject: string, body: string): Promise<ToolResult<{ messageId: string }>> {
    try {
      // Create RFC 2822 formatted email
      const email = [
        `To: ${to}`,
        `Subject: ${subject}`,
        'Content-Type: text/html; charset=utf-8',
        '',
        body,
      ].join('\n');

      // Encode in base64url format
      const encodedEmail = Buffer.from(email)
        .toString('base64')
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');

      const response = await this.gmail.users.messages.send({
        userId: 'me',
        requestBody: {
          raw: encodedEmail,
        },
      });

      return {
        success: true,
        data: { messageId: response.data.id! },
        message: `Email sent successfully to ${to}`,
      };
    } catch (error: any) {
      return {
        success: false,
        error: `Failed to send email: ${error.message}`,
      };
    }
  }

  // ========== HELPER METHODS ==========

  private parseEmail(gmailMessage: gmail_v1.Schema$Message): Email {
    const headers = gmailMessage.payload?.headers || [];
    
    const getHeader = (name: string): string => {
      const header = headers.find(h => h.name?.toLowerCase() === name.toLowerCase());
      return header?.value || '';
    };

    const subject = getHeader('Subject');
    const from = getHeader('From');
    const to = getHeader('To');
    const date = getHeader('Date');

    // Extract email body
    let body = '';
    const snippet = gmailMessage.snippet || '';

    if (gmailMessage.payload?.body?.data) {
      body = this.decodeBase64(gmailMessage.payload.body.data);
    } else if (gmailMessage.payload?.parts) {
      // Handle multipart emails
      for (const part of gmailMessage.payload.parts) {
        if (part.mimeType === 'text/plain' || part.mimeType === 'text/html') {
          if (part.body?.data) {
            body = this.decodeBase64(part.body.data);
            break;
          }
        }
      }
    }

    // Clean up body (remove HTML tags for plain text)
    body = body.replace(/<[^>]*>/g, '').trim();

    const isRead = !gmailMessage.labelIds?.includes('UNREAD');

    return {
      id: gmailMessage.id!,
      threadId: gmailMessage.threadId!,
      subject,
      from,
      to,
      date,
      snippet,
      body: body || snippet,
      labels: gmailMessage.labelIds || [],
      isRead,
    };
  }

  private decodeBase64(data: string): string {
    // Gmail uses base64url encoding
    const base64 = data.replace(/-/g, '+').replace(/_/g, '/');
    return Buffer.from(base64, 'base64').toString('utf-8');
  }
}