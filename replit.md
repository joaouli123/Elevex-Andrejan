# Elevex - Technical Elevator Diagnostic SaaS

## Overview

Elevex is a SaaS web application for technical elevator diagnostics. Users ask questions and receive AI-powered responses based exclusively on a technical knowledge database (RAG approach). The platform includes user authentication with device session management, subscription plans with payment integration, and an admin dashboard for content management.

**Slogan:** "Elevex: Inteligência técnica instantânea" (Elevex: Instant technical intelligence)

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework:** React with TypeScript, bundled via Vite
- **Routing:** Wouter (lightweight React router)
- **State Management:** TanStack React Query for server state
- **UI Components:** shadcn/ui component library with Radix UI primitives
- **Styling:** Tailwind CSS with custom ELEVEX brand theme (blue/white)
- **Animations:** Framer Motion for page transitions and UI effects
- **Path Aliases:** `@/` maps to `client/src/`, `@shared/` maps to `shared/`

### Backend Architecture
- **Runtime:** Node.js with Express
- **Language:** TypeScript (ESM modules)
- **API Design:** RESTful endpoints under `/api/` prefix
- **Session Management:** Express-session with PostgreSQL store via connect-pg-simple (production-ready)
- **File Uploads:** Multer for PDF document uploads (2GB limit)
- **Email:** Nodemailer for transactional emails

### Database Layer
- **ORM:** Drizzle ORM with PostgreSQL dialect
- **Schema Location:** `shared/schema.ts` (shared between frontend/backend)
- **Migrations:** Drizzle-kit with output to `./migrations`
- **Connection:** Uses `DATABASE_URL` environment variable

### Core Data Models
- **Users:** Authentication, roles (user/admin), subscription plans
- **Active Devices:** Device-based session tracking per user
- **Technical Knowledge:** Elevator diagnostic knowledge base (brand, model, problem, solution)
- **Chat Sessions/Messages:** Conversation history for AI interactions
- **PDF Documents:** Uploaded technical manuals with extracted text content
- **Suggestions:** User feedback/feature requests

### Authentication Flow
- JWT-based with device ID tracking (stored in localStorage)
- Device limit enforcement per subscription plan
- Role-based access control (user vs admin routes)
- **Email Verification:** Required for all new user registrations (24-hour token expiration)
  - Verification pending page with resend functionality
  - Cryptographically secure tokens via `crypto.randomBytes()`
- **Password Reset:** "Esqueci minha senha" feature on login page
  - Sends secure temporary password via email
  - User can login with temp password and change it afterward

### AI Integration
- Responses generated exclusively from technical knowledge database
- RAG-style approach: search knowledge base → formulate response
- Default greeting prompts user for elevator brand, model, and fault
- Fallback message when information not found in database

### Subscription Plans
- Free, Starter, Pro, Enterprise tiers
- Different message limits and device allowances per plan
- Mercado Pago integration planned for payment processing

## External Dependencies

### Database
- **PostgreSQL:** Primary database, connection via `DATABASE_URL` environment variable

### AI Services
- **OpenAI API:** Via Replit AI Integrations (`AI_INTEGRATIONS_OPENAI_API_KEY`, `AI_INTEGRATIONS_OPENAI_BASE_URL`)
- Used for chat completions and image generation capabilities

### Email
- **SMTP:** Configurable via `SMTP_HOST`, `SMTP_PORT` environment variables (defaults to Gmail SMTP)

### Payment Processing
- **Mercado Pago:** Integrated via official SDK (`mercadopago` npm package)
  - Checkout Pro flow: Creates preference → Redirects to Mercado Pago → Returns to app
  - Required secret: `MERCADOPAGO_ACCESS_TOKEN` (get from Mercado Pago Developer Portal)
  - Webhook endpoint: `/api/checkout/webhook` for payment notifications
  - Payment result pages: `/payment/success`, `/payment/failure`, `/payment/pending`

### Third-Party Libraries
- **pdf-parse:** Extract text content from uploaded PDF documents
- **uuid:** Generate unique device identifiers
- **date-fns:** Date formatting and manipulation (with Portuguese locale support)

### Replit-Specific Integrations
- `@replit/vite-plugin-runtime-error-modal`: Development error overlay
- `@replit/vite-plugin-cartographer`: Development tooling
- `@replit/vite-plugin-dev-banner`: Development banner
- Batch processing utilities for rate-limited API calls (`server/replit_integrations/batch/`)
- Chat routes integration (`server/replit_integrations/chat/`)
- Image generation routes (`server/replit_integrations/image/`)