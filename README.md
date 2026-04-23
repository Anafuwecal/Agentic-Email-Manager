# Email Manager

An intelligent, full-stack email management platform powered by multi-agent AI orchestration. Email Manager enables users to search, summarize, and compose emails through natural language conversations with specialized AI agents.

## Table of Contents

- [Project Overview](#project-overview)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Features](#features)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Quick Start](#quick-start)
- [Detailed Setup](#detailed-setup)
- [Development](#development)
- [Building for Production](#building-for-production)
- [API Overview](#api-overview)
- [Contributing](#contributing)
- [Troubleshooting](#troubleshooting)
- [License](#license)

## Project Overview

Email Manager is a modern web application that leverages multi-agent AI to provide intelligent email management capabilities. Instead of traditional email interfaces, users interact through a conversational chat interface, commanding AI agents to perform complex email tasks through natural language.

**Core Capabilities:**
- Search and retrieve emails using natural language queries
- Summarize email threads and content intelligently
- Draft professional emails with template support
- Send emails with user confirmation
- Maintain conversation history with context awareness

**Use Cases:**
- Quick email searches without Gmail UI
- Automated email summarization for busy professionals
- Professional email composition assistance
- Email workflow automation through conversational commands

## Architecture

### System Overview

```
User Browser
    ↓
Frontend (Vue 3 + Vite)
    ↓
REST API (Backend)
    ↓
Agent Orchestrator
├── Manager Agent
├── Finder Agent
├── Summarizer Agent
└── Composer Agent
    ↓
External Services
├── Gmail API
├── Groq LLM
└── Supabase Database
```

### Multi-Agent System

Email Manager uses four specialized AI agents working in concert:

1. **Manager Agent**: Analyzes user requests and routes them to appropriate specialists
2. **Finder Agent**: Searches and retrieves emails from Gmail using intelligent query construction
3. **Summarizer Agent**: Processes email content and creates structured summaries
4. **Composer Agent**: Drafts professional emails and manages sending with confirmation

### Component Architecture

**Frontend:**
- Single-page application with Vue 3 and Composition API
- Responsive design with Tailwind CSS
- Real-time chat interface with conversation history
- OAuth 2.0 authentication with Google

**Backend:**
- Hono web framework for lightweight HTTP routing
- VoltAgent framework for AI agent management
- Supabase for database and user management
- JWT-based authentication and authorization
- CORS support for frontend communication

## Tech Stack

### Frontend
- **Framework**: Vue 3 with Composition API
- **Build Tool**: Vite
- **Language**: TypeScript
- **Styling**: Tailwind CSS + PostCSS
- **State Management**: Pinia
- **Routing**: Vue Router
- **HTTP Client**: Axios
- **Code Quality**: ESLint, Prettier, Oxlint

### Backend
- **Runtime**: Node.js (20.19.0+)
- **Framework**: Hono
- **AI Framework**: VoltAgent
- **LLM**: Groq (Llama 3.3 70B)
- **Language**: TypeScript
- **Database**: Supabase (PostgreSQL)
- **Auth**: Google OAuth 2.0, JWT
- **APIs**: Gmail API (googleapis)

### External Services
- **LLM Provider**: Groq (for AI agent inference)
- **Database**: Supabase (PostgreSQL)
- **Email API**: Gmail (via Google APIs)
- **Authentication**: Google OAuth 2.0

## Features

### User-Facing Features
- Natural language email search
- AI-powered email summarization
- Email composition with templates
- Conversation history tracking
- Dark mode support
- Responsive mobile interface
- Real-time agent feedback
- Email preview with formatting

### Technical Features
- Multi-agent orchestration system
- JWT-based API authentication
- CORS-enabled REST API
- Error handling and validation
- Request/response logging
- Conversation persistence
- Asynchronous message processing
- Template-based email generation

## Project Structure

```
EmailManager/
├── frontend/                    # Vue 3 Frontend Application
│   ├── src/
│   │   ├── components/         # Reusable Vue components
│   │   ├── composables/        # Vue 3 composables
│   │   ├── services/           # API service layer
│   │   ├── stores/             # Pinia state stores
│   │   ├── types/              # TypeScript type definitions
│   │   ├── views/              # Page components
│   │   ├── assets/             # Static assets and styles
│   │   ├── router/             # Route configuration
│   │   ├── App.vue             # Root component
│   │   └── main.ts             # Application entry point
│   ├── index.html              # HTML template
│   ├── package.json            # Dependencies
│   ├── tsconfig.json           # TypeScript config
│   ├── vite.config.ts          # Vite configuration
│   ├── tailwind.config.js      # Tailwind CSS config
│   └── README.md               # Frontend documentation
│
├── backend/                     # Node.js Backend API
│   ├── src/
│   │   ├── agents/             # AI agents implementation
│   │   │   ├── manager.agent.ts
│   │   │   ├── finder.agent.ts
│   │   │   ├── summarizer.agent.ts
│   │   │   ├── composer.agent.ts
│   │   │   └── orchestrator.ts
│   │   ├── middleware/         # Express/Hono middleware
│   │   ├── services/           # Business logic services
│   │   ├── tools/              # Agent tools
│   │   ├── templates/          # Email templates
│   │   ├── types/              # TypeScript definitions
│   │   └── index.ts            # Server entry point
│   ├── package.json            # Dependencies
│   ├── tsconfig.json           # TypeScript config
│   ├── .env                    # Environment variables
│   └── README.md               # Backend documentation
│
├── .git/                        # Git repository
├── .gitignore                   # Git ignore rules
└── README.md                    # This file
```

## Prerequisites

- **Node.js**: Version 20.19.0 or >= 22.12.0
- **npm or yarn**: Package manager
- **Git**: Version control
- **Google Cloud Account**: For Gmail API and OAuth
- **Supabase Account**: For database and backend services
- **Groq API Key**: For LLM access

### System Requirements
- 2GB RAM minimum
- 500MB disk space for dependencies
- Modern web browser (Chrome, Firefox, Safari, Edge)

## Quick Start

### 1. Clone the Repository

```bash
git clone <repository-url>
cd EmailManager
```

### 2. Setup Backend

```bash
cd backend

# Install dependencies
npm install

# Create .env file (see Detailed Setup section)
cp .env.example .env
# Edit .env with your credentials

# Start development server
npm run dev
```

Backend will run on `http://localhost:3141`

### 3. Setup Frontend

In a new terminal:

```bash
cd frontend

# Install dependencies
npm install

# Create .env file
cat > .env << EOF
VITE_API_URL=http://localhost:3141
EOF

# Start development server
npm run dev
```

Frontend will run on `http://localhost:5173`

### 4. Access the Application

Open your browser and navigate to `http://localhost:5173`

## Detailed Setup

### Backend Configuration

1. Create `backend/.env`:

```env
# Node Environment
NODE_ENV=development
PORT=3141
DB_PASSWORD=<your-password>

# Groq API
GROQ_API_KEY=<your-groq-api-key>

# Supabase
SUPABASE_URL=<your-supabase-url>
SUPABASE_ANON_KEY=<your-supabase-anon-key>
SUPABASE_SERVICE_KEY=<your-supabase-service-key>

# Gmail OAuth
GMAIL_CLIENT_ID=<your-gmail-client-id>
GMAIL_CLIENT_SECRET=<your-gmail-client-secret>
GMAIL_REDIRECT_URI=http://localhost:3141/auth/callback

# JWT
JWT_SECRET=<generate-random-string>
JWT_EXPIRES_IN=30d

# Frontend URL
FRONTEND_URL=http://localhost:5173
```

2. Setup Google OAuth:
   - Go to [Google Cloud Console](https://console.cloud.google.com/)
   - Create a new project
   - Enable Gmail API
   - Create OAuth 2.0 Desktop credentials
   - Add authorized redirect URI: `http://localhost:3141/auth/callback`
   - Copy Client ID and Secret to `.env`

3. Setup Supabase:
   - Create a Supabase project
   - Create required tables (users, conversations, messages)
   - Copy project URL and API keys to `.env`

### Frontend Configuration

Create `frontend/.env`:

```env
VITE_API_URL=http://localhost:3141
```

## Development

### Running Both Services

**Terminal 1 - Backend:**
```bash
cd backend
npm run dev
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
```

### Backend Development

```bash
cd backend

# Start dev server with hot reload
npm run dev

# Build for production
npm run build

# Run compiled version
npm start

# Type checking
npx tsc --noEmit
```

### Frontend Development

```bash
cd frontend

# Start dev server
npm run dev

# Type checking
npm run type-check

# Linting
npm run lint

# Code formatting
npm run format

# Build for production
npm run build

# Preview production build
npm run preview
```

### Code Quality

**Backend:**
- TypeScript strict mode enabled
- ESLint configuration available
- Prettier formatting supported

**Frontend:**
- TypeScript strict mode enabled
- ESLint with Vue plugins
- Oxlint for additional checks
- Prettier formatting
- Run: `npm run lint && npm run format`

## Building for Production

### Backend Build

```bash
cd backend

# Compile TypeScript
npm run build

# Output: dist/index.js
```

Run production:
```bash
NODE_ENV=production node dist/index.js
```

### Frontend Build

```bash
cd frontend

# Type-check, build, and minify
npm run build

# Output: dist/ directory
```

### Docker Deployment (Optional)

**Backend Dockerfile:**
```dockerfile
FROM node:22-alpine
WORKDIR /app
COPY backend/package*.json ./
RUN npm ci --only=production
COPY backend/dist ./dist
EXPOSE 3141
CMD ["node", "dist/index.js"]
```

**Frontend Dockerfile:**
```dockerfile
FROM node:22-alpine as build
WORKDIR /app
COPY frontend/package*.json ./
RUN npm ci
COPY frontend .
RUN npm run build

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

Build and run:
```bash
docker build -t email-manager-backend -f backend.dockerfile .
docker build -t email-manager-frontend -f frontend.dockerfile .
docker run -p 3141:3141 email-manager-backend
docker run -p 80:80 email-manager-frontend
```

## API Overview

### Authentication Endpoints

**GET /auth/google**
- Initiates OAuth flow
- Redirects to Google consent screen

**GET /auth/callback**
- Processes OAuth callback
- Returns JWT token

### Chat Endpoints

**POST /api/agent/chat** (Requires JWT)
```json
{
  "message": "Find unread emails from today"
}
```

**GET /api/conversations** (Requires JWT)
- Returns conversation history

**GET /api/conversations/:id/messages** (Requires JWT)
- Returns messages from specific conversation

### Health Check

**GET /health**
- Server status and agent information

See [Backend README](./backend/README.md) for complete API documentation.

## Development Workflow

### Making Changes

1. **Backend Changes:**
   - Modify files in `backend/src/`
   - Dev server auto-reloads with `npm run dev`
   - Test with API calls

2. **Frontend Changes:**
   - Modify files in `frontend/src/`
   - Dev server hot-reloads automatically
   - Test in browser at `http://localhost:5173`

### Git Workflow

```bash
# Create feature branch
git checkout -b feature/your-feature

# Make changes
# ... edit files ...

# Commit changes
git add .
git commit -m "feat: describe your changes"

# Push to repository
git push origin feature/your-feature
```

### Code Quality Checklist

Before committing:

**Backend:**
```bash
cd backend
npm run build
```

**Frontend:**
```bash
cd frontend
npm run type-check
npm run lint
npm run format
```

## Troubleshooting

### Common Issues

**Backend won't start**
- Check .env file exists and has required variables
- Verify Node.js version >= 20.19.0
- Check port 3141 is not in use
- Review console for error messages

**Frontend won't connect**
- Verify backend is running on 3141
- Check VITE_API_URL in frontend/.env
- Check browser console for network errors
- Clear browser cache and localStorage

**OAuth issues**
- Verify credentials in .env
- Check redirect URI matches Google Cloud config
- Ensure Gmail API is enabled
- Clear browser cookies

**Database errors**
- Verify Supabase credentials
- Check internet connectivity
- Verify tables exist in database
- Check service key permissions

**Build errors**
```bash
# Clean install
rm -rf node_modules package-lock.json
npm install

# Clear cache
rm -rf dist .vite
npm run build
```

### Getting Help

1. Check individual README files:
   - [Backend README](./backend/README.md)
   - [Frontend README](./frontend/README.md)

2. Review error messages in:
   - Backend console output
   - Browser DevTools console
   - Network tab in browser

3. Check environment configuration:
   - Verify all .env variables
   - Check service credentials validity

## Performance Optimization

### Backend
- Agent responses are cached
- Database connection pooling
- Asynchronous message processing
- 180-second timeout for long-running tasks

### Frontend
- Code splitting via Vite
- Lazy-loaded routes
- Tailwind CSS JIT mode
- Optimized bundle size
- localStorage caching

## Security Considerations

- JWT tokens stored in localStorage
- CORS configured for frontend origin only
- Environment variables for sensitive data
- OAuth 2.0 for Gmail authentication
- Input validation on all endpoints
- No hardcoded secrets in code

### Best Practices

1. Never commit .env files
2. Rotate API keys regularly
3. Use strong JWT secret
4. Keep dependencies updated
5. Enable HTTPS in production
6. Use environment-specific configs

## Deployment

### Environment Variables by Stage

**Development:**
```
NODE_ENV=development
PORT=3141
```

**Production:**
```
NODE_ENV=production
PORT=3141 (or your production port)
```

### Hosting Options

- **Backend**: Heroku, Railway, Render, AWS EC2, DigitalOcean
- **Frontend**: Vercel, Netlify, GitHub Pages, AWS S3 + CloudFront

### Pre-deployment Checklist

- [ ] Run full test suite
- [ ] Check all environment variables
- [ ] Build backend: `npm run build`
- [ ] Build frontend: `npm run build`
- [ ] Review console for warnings/errors
- [ ] Test OAuth flow end-to-end
- [ ] Verify API endpoints work
- [ ] Check database migrations applied

## Contributing

1. Fork the repository
2. Create feature branch: `git checkout -b feature/your-feature`
3. Make changes and test thoroughly
4. Run linting and formatting
5. Commit with descriptive messages
6. Push to your fork
7. Open Pull Request

### Code Standards

- TypeScript strict mode compliance
- Consistent naming conventions
- Comprehensive error handling
- Clear code comments for complex logic
- No console logs in production code

## License

ISC

## Version

1.0.0

## Support

For detailed component documentation:
- Frontend: See [frontend/README.md](./frontend/README.md)
- Backend: See [backend/README.md](./backend/README.md)

For issues or questions, please open an issue in the repository.

## Acknowledgments

- **VoltAgent**: Multi-agent AI orchestration framework
- **Groq**: High-performance LLM inference
- **Supabase**: Open-source backend platform
- **Vue 3**: Progressive JavaScript framework
- **Hono**: Lightweight web framework

---

**Last Updated**: April 2026

**Project Status**: Active Development
