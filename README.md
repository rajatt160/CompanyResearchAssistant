# Company Research Assistant Chatbot

A conversational AI agent that helps users research companies and generate account plans through natural chat interactions, built with Next.js, TypeScript, and MCP (Model Context Protocol) architecture.

## Architecture

This application uses a three-layer architecture:

1. **AI Model Layer**: Handles conversation and reasoning, calls tools via MCP
2. **MCP Server Layer**: Exposes tools for research and account plan management
3. **Backend/Data Layer**: Stores account plans and manages data sources

## Tech Stack

- **Frontend**: Next.js 14+ (App Router) with TypeScript, React
- **MCP Server**: Node.js/TypeScript implementing Model Context Protocol
- **AI Model**: Google Gemini API
- **Database**: MongoDB (or PostgreSQL)
- **Styling**: Tailwind CSS

## Getting Started

### Prerequisites

- Node.js 18+ and npm/yarn
- MongoDB (or PostgreSQL) database
- Gemini API key

### Installation

1. Clone the repository
2. Install dependencies:
```bash
npm install
```

3. Copy environment variables:
```bash
cp .env.local.example .env.local
```

4. Update `.env.local` with your API keys and database URL

5. Run the development server:
```bash
npm run dev
```

6. (Optional) Run MCP server separately:
```bash
npm run mcp-server
```

Open [http://localhost:3000](http://localhost:3000) to see the application.

## Features

- **Natural Conversation**: Chat-based interface for researching companies
- **Account Plan Generation**: Automatically generates structured account plans
- **Section Editing**: Update specific sections of account plans
- **Conflict Detection**: Identifies conflicting information and asks for clarification
- **Progress Updates**: Real-time feedback during research operations

## Design Decisions

- **MCP Architecture**: Standardizes tool interface, model discovers tools automatically
- **Separation of Concerns**: AI handles conversation, MCP handles data operations
- **Streaming Responses**: Real-time feedback improves UX
- **Editable Account Plans**: JSON structure allows section-level updates via MCP tools
- **Context Management**: Model maintains conversation history for coherence

## Testing Scenarios

The application is designed to handle:
- **Confused User**: Vague requests with clarifying questions
- **Efficient User**: Quick research and plan generation
- **Chatty User**: Maintains context through off-topic conversations
- **Edge Cases**: Invalid inputs, requests beyond capabilities, API failures

### Running Tests

**Manual Testing**: See `MANUAL_TESTING_GUIDE.md` for step-by-step testing instructions for each user persona.

**Automated Testing**: Run the test scenarios script:
```bash
npm run test-scenarios
```

This will test all user personas automatically and provide a summary of results. Make sure the dev server is running first (`npm run dev`).

Test results can be recorded in `TEST_RESULTS.md`.

# chatbot
