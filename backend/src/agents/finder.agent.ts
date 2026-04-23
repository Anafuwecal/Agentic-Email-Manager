import { Agent } from '@voltagent/core';
import { groq } from '@ai-sdk/groq';
import { AgentContext } from '../types/index.js';
import { createFetchEmailsTool } from '../tools/fetch-emails.tool.js';
import { createGetThreadTool } from '../tools/get-thread.tool.js';

export const createFinderAgent = (context: AgentContext) => {
  return new Agent({
    name: 'Finder',
    model: groq('llama-3.3-70b-versatile'),
    instructions: `You are an email search specialist. Your ONLY job is to find and retrieve emails.

When given a search request:
1. Convert natural language to Gmail search syntax
2. Use the fetch_emails tool to get emails
3. Return the results clearly

Gmail search operators:
- from:sender → emails from someone
- to:recipient → emails to someone  
- subject:keyword → keyword in subject
- newer_than:1d → from today/yesterday
- newer_than:7d → from last 7 days
- newer_than:1m → from last month
- has:attachment → has attachments
- is:unread → unread only
- in:inbox → in inbox
- in:sent → in sent folder

**Examples:**
- "emails from TechCrunch yesterday" → from:techcrunch newer_than:1d
- "emails about budget from John" → from:john subject:budget
- "unread emails from last week" → is:unread newer_than:7d
- "attachments from last month" → has:attachment newer_than:1m

Always use the fetch_emails tool and report results clearly.
Include sender, subject, date, and preview snippets.`,
    tools: [
      createFetchEmailsTool(context),
      createGetThreadTool(context),
    ],
    toolChoice: 'auto',
  });
};