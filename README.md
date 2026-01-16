# Articulation & Understanding Tool

A structured thinking enforcement system that prevents vague reasoning through forced articulation, AI pressure, and delayed reconstruction testing.

## Philosophy

This is **not** a chatbot or learning tool. It's a thinking enforcement system that:

- Prevents skipping reasoning steps
- Detects vague thinking
- Applies pressure via AI without teaching
- Tracks reasoning over time

**No examples. No guidance. No tutorials.** Users must struggle with articulation.

## Features

### 1. Forced Articulation
5 required fields with strict validation:
- What it is (≤120 chars)
- Why it exists (≤120 chars)
- How it works (≤180 chars)
- Must stay true (≤120 chars)
- How it fails (≤120 chars)

**Blocking validation:**
- Banned phrases ("it depends", "complex", "many factors", etc.)
- Character limits
- Empty causality detection
- Duplicate sentence detection

### 2. AI Review
AI analyzes articulation and:
- Detects vagueness
- Identifies circular logic
- Asks ONE pressure question

**AI never teaches or explains.** Tone is neutral and direct.

### 3. Compression Test
Two-step compression:
1. Compress to 3 sentences
2. Compress to 1 sentence

AI flags if compression loses critical meaning.

### 4. Reconstruction (Delayed)
After 24-72 hours, user must reconstruct articulation from memory.

AI compares to original and identifies gaps.

## State Machine

```
START → ARTICULATION → AI_REVIEW → COMPRESSION → WAIT → RECONSTRUCTION → DONE
```

**No skipping allowed.** State machine enforces sequential progression.

## Tech Stack

- **Frontend:** Next.js 14 (App Router), TypeScript, Tailwind CSS
- **Backend:** Next.js API Routes, Server Actions
- **Database:** PostgreSQL (or SQLite for development)
- **ORM:** Prisma
- **AI:** OpenAI GPT-4

## Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment

Copy `.env.local.example` to `.env.local`:

```bash
cp .env.local.example .env.local
```

Edit `.env.local`:

```env
DATABASE_URL="postgresql://user:password@localhost:5432/articulation_tool"
OPENAI_API_KEY="your-openai-api-key-here"
WAIT_PERIOD_HOURS=24
```

For development with SQLite:

```env
DATABASE_URL="file:./dev.db"
```

### 3. Initialize Database

```bash
npx prisma generate
npx prisma db push
```

For production, use migrations:

```bash
npx prisma migrate dev --name init
```

### 4. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Project Structure

```
articulation-tool/
├── app/
│   ├── page.tsx                    # Object Entry
│   ├── articulate/[objectId]/      # Forced Articulation
│   ├── review/[objectId]/          # AI Review
│   ├── compress/[objectId]/        # Compression Test
│   ├── reconstruct/[objectId]/     # Reconstruction
│   ├── api/
│   │   ├── object/                 # Create object
│   │   ├── articulation/           # Save/get articulation
│   │   ├── ai/review/              # AI review
│   │   ├── compress/               # Compression
│   │   └── reconstruct/            # Reconstruction
│   ├── layout.tsx
│   └── globals.css
├── components/
│   ├── ArticulationField.tsx       # Reusable field with validation
│   ├── ValidationError.tsx         # Error display
│   └── StateGuard.tsx              # State machine enforcement
├── lib/
│   ├── db.ts                       # Prisma client
│   ├── validation.ts               # Validation logic
│   ├── ai.ts                       # AI integration
│   ├── state-machine.ts            # State management
│   └── types.ts                    # TypeScript types
├── prisma/
│   └── schema.prisma               # Database schema
└── .env.local                      # Environment variables
```

## Database Schema

### Objects
- `id`: UUID
- `title`: String
- `state`: Enum (START, ARTICULATION, AI_REVIEW, COMPRESSION, WAIT, RECONSTRUCTION, DONE)
- `waitUntil`: DateTime (for WAIT state)

### Articulations
- Versioned articulation attempts
- 5 required fields

### AIFeedback
- Issues detected
- Pressure question
- User answer

### Compressions
- 3-sentence version
- 1-sentence version
- AI warnings

### Reconstructions
- Reconstructed text
- AI gap analysis

### Metrics
- Revision count
- Time per step
- Compression ratio
- Reconstruction gap count

## Validation Rules

### Banned Phrases
- "it depends"
- "complex"
- "many factors"
- "various reasons"
- "generally"
- "usually"
- "basically"
- "essentially"
- "kind of"
- "sort of"

### Character Limits
- What it is: 120
- Why it exists: 120
- How it works: 180
- Must stay true: 120
- How it fails: 120

### Other Rules
- No empty causality ("because" without mechanism)
- No duplicate sentences across fields

## AI Integration

### Allowed Actions
- Detect vagueness
- Detect circular logic
- Ask pressure questions
- Flag compression loss
- Identify reconstruction gaps

### Forbidden Actions
- Explaining concepts
- Giving examples
- Rewriting user input
- Adding new ideas

### Tone
- Neutral
- Direct
- Non-encouraging

## Metrics Tracked

- Number of revisions
- Time per step
- Compression shrink ratio
- Reconstruction gap count

**Not tracked:** Streaks, daily usage, engagement scores

## Explicit Non-Goals

This system does **NOT** include:
- Onboarding flows
- Tutorials
- Sample answers
- Community features
- AI explanations
- "Make it clearer" buttons

If users feel guided, the system has failed.

## Definition of Done

The system is correct if:
- ✅ Users cannot proceed with vague answers
- ✅ AI never teaches
- ✅ Reasoning history is preserved
- ✅ Reconstruction reveals gaps clearly

## Development

### Run Prisma Studio
```bash
npx prisma studio
```

### Reset Database
```bash
npx prisma migrate reset
```

### Build for Production
```bash
npm run build
npm start
```

## License

MIT
