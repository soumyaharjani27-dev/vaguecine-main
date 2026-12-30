# VAGUECINE
### A Vaccine for Vague Projects.

**Turning vague ideas into clear requirements, aligned expectations, and actionable project briefs.**

<p align="center">
  <a href="https://vaguecine-main.vercel.app/">
    <img src="https://img.shields.io/badge/Live%20Demo-Visit%20VAGUECINE-6C63FF?style=for-the-badge" alt="Live Demo"/>
  </a>
  <a href="https://github.com/soumyaharjani27-dev/vaguecine-main">
    <img src="https://img.shields.io/badge/GitHub-Repository-black?style=for-the-badge&logo=github" alt="GitHub"/>
  </a>
</p>

---

## The Problem

Every successful project starts with an idea. But not every idea starts with clarity.

Clients often approach developers with requests like:

- "Build something modern and user-friendly."
- "I want a website similar to this, but better."
- "Make it scalable. We can discuss the details later."

What follows?

Miscommunication. Unclear expectations. Scope creep. Endless revisions. Wasted time and resources.

The problem isn't a lack of ideas. **It's a lack of structured requirements.**

## Our Solution

**VAGUECINE is an AI-powered project clarity platform** designed to bridge the communication gap between clients and builders.

It transforms ambiguous project descriptions into structured requirements through AI-assisted analysis, targeted clarification questions, and collaborative client feedback.

Instead of letting assumptions drive development, VAGUECINE helps teams establish clarity before the first line of code is written.

## Key Features

### 1. AI-Powered Project Diagnosis
Analyze vague project descriptions and identify missing information, unclear expectations, and potential scope gaps using AI.

### 2. Structured Requirement Discovery
Convert unstructured ideas into meaningful project requirements, helping builders understand what actually needs to be delivered.

### 3. Intelligent Clarification Questions
Generate targeted questions that address missing details and help eliminate ambiguity before development begins.

### 4. Client Collaboration
Share questionnaire links with clients so they can provide answers, clarify expectations, and participate in defining the project scope.

### 5. Dynamic Project Briefs
Bring project information and client responses together into a more actionable brief, reducing the gap between initial expectations and implementation.

### 6. Project Management Dashboard
Organize projects, monitor their progress, and keep important project information accessible in one workspace.

### 7. Secure User Authentication
Support account registration, email verification, and authenticated workspaces with Supabase.

---

## How It Works

```mermaid
flowchart TD
    A["Client / Builder submits a vague idea"] --> B["AI-powered project diagnosis"]
    B --> C["Identify missing requirements"]
    C --> D["Generate clarification questions"]
    D --> E["Share questionnaire with client"]
    E --> F["Client submits answers"]
    F --> G["Build a structured project brief"]
    G --> H["Move forward with clearer expectations"]
```

**The goal:** Move from assumptions to alignment before development begins.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, TypeScript |
| Build Tool | Vite |
| Styling | Tailwind CSS |
| Backend | Node.js, Express |
| Database | Supabase PostgreSQL |
| Authentication | Supabase Auth |
| AI Integration | Google Gemini API |
| Deployment | Vercel |

---

## Getting Started

### Prerequisites

Make sure you have the following installed:

- Node.js
- npm
- A Supabase project
- A Google Gemini API key

### 1. Clone the repository

```bash
git clone https://github.com/soumyaharjani27-dev/vaguecine-main.git
cd vaguecine-main
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file in the project root.

Add the following variables:

```env
SUPABASE_URL=your_supabase_project_url
SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

GEMINI_API_KEY=your_gemini_api_key

SESSION_SECRET=your_secure_random_secret
APP_URL=http://localhost:3000
```

Replace the placeholder values with your own credentials.

**Important:** Never commit your `.env` file or expose your Supabase service role key, session secret, or Gemini API key in frontend code.

### 4. Start the development server

```bash
npm run dev
```

### 5. Build for production

```bash
npm run build
```

### 6. Run tests

```bash
npm test
```

### 7. Type-check the project

```bash
npm run lint
```

---

## Project Structure

```text
vaguecine-main/
│
├── api/                  # Serverless API entry point
├── src/
│   ├── components/       # Reusable UI components
│   ├── data/             # Application data
│   └── utils/            # Shared utilities and logic
│
├── public/               # Static assets
├── tests/                # Integration tests
│
├── server.ts             # Express backend
├── package.json          # Dependencies and scripts
├── vercel.json           # Vercel deployment configuration
└── vite.config.ts        # Vite configuration
```

---

## Live Application

Experience VAGUECINE here:

**https://vaguecine-main.vercel.app/**

Explore the platform and see how unclear project ideas can become more structured and actionable.

---

## Why VAGUECINE?

We believe that a significant amount of project failure begins before development even starts.

Traditional project workflows often depend on lengthy meetings, scattered messages, and assumptions about what clients actually want.

VAGUECINE introduces a clarity-first approach:

- Understand before building.
- Clarify before committing.
- Align before delivering.

**We don't just help teams manage projects. We help them understand what they are building in the first place.**

---

## Team

**Built by:**

- **Soumya Harjani**
- **Prashasti Kataria**

VIT Bhopal University

---

## Our Vision

To make project clarity a standard part of software development.

We envision a world where developers spend less time interpreting vague requests and more time building solutions that solve the right problems.

**VAGUECINE — Because great projects deserve clear beginnings.**

---

<p align="center">
  <b>Built with clarity. Powered by AI. Designed for better collaboration.</b>
</p>
