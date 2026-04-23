# Email Manager - Backend

A powerful TypeScript-based backend service that manages email interactions using multi-agent AI orchestration. Built with Hono, VoltAgent, and integrated with Gmail and Supabase.

## Table of Contents

- [Overview](#overview)
- [Architecture](#architecture)
- [Features](#features)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Configuration](#configuration)
- [Project Structure](#project-structure)
- [API Endpoints](#api-endpoints)
- [Agents](#agents)
- [Running the Server](#running-the-server)
- [Development](#development)
- [Build and Deployment](#build-and-deployment)

## Overview

Email Manager Backend is an AI-powered email service that leverages a multi-agent architecture to handle complex email tasks. It supports searching, summarizing, and composing emails through an intelligent orchestration system that routes requests to specialized agents based on user intent.

**Key Technology Stack:**
- Runtime: Node.js
- Framework: Hono (lightweight web framework)
- AI: VoltAgent + Groq LLM (Llama 3.3 70B)
- Database: Supabase (PostgreSQL)
- Authentication: Google OAuth 2.0
- Language: TypeScript

## Architecture

### Agent-Driven Design

The backend uses a multi-agent architecture orchestrated by the `AgentOrchestrator`:

```
User Request
    ↓
API Endpoint
    ↓
Agent Orchestrator
    ├→ Manager Agent (intent classification)
    ├→ Finder Agent (email search/retrieval)
    ├→ Summarizer Agent (content summarization)
    └→ Composer Agent (email drafting/sending)
    ↓
Response to Client
```

### Core Components

**Services:**
- `SupabaseService`: Database operations and user management
- `ConversationService`: Conversation history management
- `EmailService`: Gmail API integration

**Agents:**
- `Manager`: Analyzes requests and determines which agent(s) to use
- `Finder`: Searches and retrieves emails from Gmail
- `Summarizer`: Summarizes email content intelligently
- `Composer`: Drafts and sends professional emails

**Tools:**
- `fetch-emails.tool`: Gmail email retrieval
- `get-thread.tool`: Thread fetching
- `send-email.tool`: Email sending
- `get-template.tool`: Email template retrieval

## Features

- **Multi-Agent AI System**: Intelligent task routing and execution
- **Gmail Integration**: Full OAuth2 support for Gmail operations
- **Conversation Management**: Track and retrieve conversation history
- **Email Search**: Advanced Gmail query syntax support
- **Email Summarization**: AI-powered content summarization
- **Email Composition**: Template-based or custom email drafting
- **JWT Authentication**: Secure API endpoints with token-based auth
- **CORS Support**: Configurable cross-origin requests
- **Logging**: Comprehensive request/response logging

## Prerequisites

- Node.js >= 20.19.0 or >= 22.12.0
- npm or yarn
- Google Cloud Project with Gmail API enabled
- Supabase account and project
- Groq API key

## Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd EmailManager/backend
```

2. Install dependencies:
```bash
npm install
```

## Configuration

Create a `.env` file in the backend directory with the following variables:

```env
# Node Environment
NODE_ENV=development
PORT=3141
DB_PASSWORD=<your-db-password>

# LLM Configuration
GROQ_API_KEY=<your-groq-api-key>

# Supabase Configuration
SUPABASE_URL=<your-supabase-url>
SUPABASE_ANON_KEY=<your-supabase-anon-key>
SUPABASE_SERVICE_KEY=<your-supabase-service-key>

# Gmail OAuth Configuration
GMAIL_CLIENT_ID=<your-gmail-client-id>
GMAIL_CLIENT_SECRET=<your-gmail-client-secret>
GMAIL_REDIRECT_URI=http://localhost:3141/auth/callback

# JWT Configuration
JWT_SECRET=<your-jwt-secret>
JWT_EXPIRES_IN=30d

# Frontend Configuration
FRONTEND_URL=http://localhost:5173
```

### Setting Up Google OAuth

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project
3. Enable the Gmail API
4. Create OAuth 2.0 credentials (Desktop application)
5. Add authorized redirect URIs
6. Copy the Client ID and Client Secret to `.env`

### Setting Up Supabase

1. Create a Supabase project
2. Note your project URL and API keys
3. Set up required tables (users, conversations, messages)
4. Add the keys to `.env`

## Project Structure

```
backend/
├── src/
│   ├── index.ts              # Main server entry point
│   ├── agents/
│   │   ├── composer.agent.ts # Email composition agent
│   │   ├── finder.agent.ts   # Email search agent
│   │   ├── manager.agent.ts  # Request routing agent
│   │   ├── orchestrator.ts   # Agent coordinator
│   │   └── summarizer.agent.ts # Content summarization agent
│   ├── middleware/
│   │   └── auth.middleware.ts # JWT authentication
│   ├── services/
│   │   ├── conversation.service.ts # Conversation management
│   │   ├── email.service.ts  # Email operations
│   │   └── supabase.service.ts # Database service
│   ├── templates/
│   │   └── email-templates.ts # Email template definitions
│   ├── tools/
│   │   ├── fetch-emails.tool.ts
│   │   ├── get-template.tool.ts
│   │   ├── get-thread.tool.ts
│   │   └── send-email.tool.ts
│   └── types/
│       └── index.ts          # TypeScript type definitions
├── package.json
├── tsconfig.json
├── .env
└── README.md
```

## API Endpoints

### Authentication

**GET /auth/google**
- Initiates Google OAuth flow
- Redirects to Google consent screen
- Returns: OAuth authorization URL

**GET /auth/callback**
- OAuth callback endpoint
- Exchanges authorization code for tokens
- Parameters: `code` (from Google)
- Returns: Redirect to frontend with JWT token

### Chat & Agent

**POST /api/agent/chat** (Protected)
- Processes user message through agent orchestrator
- Headers: `Authorization: Bearer <jwt-token>`
- Body:
  ```json
  {
    "message": "Find emails from today"
  }
  ```
- Returns:
  ```json
  {
    "success": true,
    "response": {
      "content": "Agent response",
      "agentUsed": "Finder",
      "data": []
    }
  }
  ```

### Conversation History

**GET /api/conversations** (Protected)
- Retrieves user's conversation history
- Headers: `Authorization: Bearer <jwt-token>`
- Returns:
  ```json
  {
    "success": true,
    "conversations": [
      {
        "id": "conv-123",
        "title": "Find unread emails",
        "created_at": "2026-01-15T10:30:00Z"
      }
    ]
  }
  ```

**GET /api/conversations/:id/messages** (Protected)
- Retrieves messages from a specific conversation
- Headers: `Authorization: Bearer <jwt-token>`
- Returns:
  ```json
  {
    "success": true,
    "messages": [
      {
        "id": "msg-123",
        "role": "user",
        "content": "Search for urgent emails"
      }
    ]
  }
  ```

### Health Check

**GET /health**
- Server health status
- Returns:
  ```json
  {
    "status": "ok",
    "agents": ["Manager", "Finder", "Summarizer", "Composer"],
    "timestamp": "2026-01-15T10:30:00Z"
  }
  ```

## Agents

### Manager Agent
- **Purpose**: Analyzes incoming requests and routes to appropriate specialists
- **Capabilities**: Intent classification, request routing
- **Model**: Llama 3.3 70B (via Groq)

### Finder Agent
- **Purpose**: Searches and retrieves emails from Gmail
- **Capabilities**: Gmail query construction, email fetching, thread retrieval
- **Model**: Llama 3.3 70B (via Groq)
- **Gmail Operators**: from, to, subject, newer_than, has:attachment, is:unread, etc.

### Summarizer Agent
- **Purpose**: Summarizes email content
- **Capabilities**: Content extraction, action item identification, priority assessment
- **Model**: Llama 3.3 70B (via Groq)
- **Output Format**: Structured summaries with key points and action items

### Composer Agent
- **Purpose**: Drafts and sends professional emails
- **Capabilities**: Email composition, template application, sending
- **Model**: Llama 3.3 70B (via Groq)
- **Features**: Pre-built templates, customizable tone and format

## Running the Server

### Development Mode

```bash
npm run dev
```

Starts the server with hot-reloading using `tsx watch`.
Server runs on `http://localhost:3141` by default.

### Production Build

```bash
npm run build
```

Compiles TypeScript to JavaScript in the `dist/` directory.

### Production Server

```bash
npm start
```

Runs the compiled JavaScript from the `dist/` directory.

## Development

### Code Style

- TypeScript with strict mode enabled
- ESLint configuration available
- Prettier formatting recommended

### Debugging

The server includes comprehensive logging:

```typescript
console.log('Classified Intent:', intent);
console.log('Manager Plan:', managerResponse.text);
console.log('OAuth callback received');
```

Enable debug logging by setting:
```bash
DEBUG=* npm run dev
```

### Type Definitions

Key types are defined in `src/types/index.ts`:

```typescript
interface AgentContext {
  userId: string;
  userEmail: string;
  accessToken: string;
  refreshToken: string;
}

interface Email {
  id: string;
  subject: string;
  from: string;
  date: string;
  snippet: string;
}
```

## Build and Deployment

### Local Build

```bash
npm run build
```

Output: Compiled files in `dist/` directory

### Environment-Specific Configuration

Update `.env` based on environment:
- **Development**: `NODE_ENV=development`
- **Production**: `NODE_ENV=production`

### Docker Deployment (Optional)

Create `Dockerfile`:
```dockerfile
FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY dist ./dist
EXPOSE 3141
CMD ["node", "dist/index.js"]
```

Build and run:
```bash
docker build -t email-manager-backend .
docker run -p 3141:3141 --env-file .env email-manager-backend
```

### Performance Optimization

- Agent responses are cached where possible
- Database queries use connection pooling
- Message saving runs asynchronously
- Request timeout: 180 seconds for long-running tasks

## Troubleshooting

### Common Issues

**OAuth Token Expired**
- Tokens are automatically refreshed by the system
- Manual refresh: Re-authenticate user

**Supabase Connection Errors**
- Verify SUPABASE_URL and keys are correct
- Check network connectivity
- Ensure database tables exist

**Groq API Errors**
- Verify GROQ_API_KEY is valid
- Check API rate limits
- Review request format

**CORS Issues**
- Verify FRONTEND_URL is in CORS configuration
- Check browser console for specific errors

## Support and Contributing

For issues, feature requests, or contributions, please submit through the project repository.

## License

ISC

## Version

1.0.0
