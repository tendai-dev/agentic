# Overview

CourtAI is an AI-powered tennis court booking automation system. The application helps users automatically book tennis courts by managing their preferences, scheduling requests, and handling the booking process through AI assistance. Users can interact with the system via a chat interface and set up automated booking requests with fallback times and court preferences.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **Framework**: React 18 with TypeScript using Vite as the build tool
- **UI Framework**: Shadcn/ui components built on Radix UI primitives with Tailwind CSS for styling
- **State Management**: React Query (TanStack Query) for server state and custom auth state management
- **Routing**: Wouter for lightweight client-side routing
- **Real-time Communication**: WebSocket integration for live chat functionality

## Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Database ORM**: Drizzle ORM with PostgreSQL dialect
- **Real-time Features**: WebSocket server for chat messaging
- **API Design**: RESTful API with structured error handling middleware
- **Development Setup**: Hot module replacement with Vite integration in development mode

## Data Storage Solutions
- **Primary Database**: PostgreSQL via Neon Database serverless connection
- **Schema Design**: 
  - Users table for authentication and profile management
  - External credentials for storing encrypted tennis club website login information
  - Booking requests for managing automated court reservations with status tracking
  - Chat messages for preserving conversation history
- **Migration Strategy**: Drizzle Kit for database schema migrations and management

## Authentication and Authorization
- **Authentication Method**: Simple email-based authentication (designed to be replaced with Clerk in production)
- **Session Management**: Currently implemented as client-side state management
- **Security**: Encrypted password storage for external tennis club credentials

## External Service Integrations
- **AI Processing**: OpenAI GPT-5 integration for intelligent chat responses and booking action interpretation
- **Tennis Club Integration**: Automated booking system designed to interface with external tennis club booking platforms
- **WebSocket Communication**: Real-time bidirectional communication between client and server for instant chat responses

The system follows a modular architecture with clear separation between frontend UI components, backend API routes, shared schema definitions, and database operations. The application is designed for scalability with proper error handling, type safety throughout the stack, and a foundation for future integrations with multiple tennis club booking systems.