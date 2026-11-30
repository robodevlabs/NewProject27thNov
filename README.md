# Basistra Rishi Banshawali

A long-term digital genealogy platform built with **RoboDev Labs** to preserve the lineage of **Sirapati Rishi** (19th generation), provide an interactive family tree, allow descendants to register missing generations, and equip administrators with verification and approval tools.

## Technology Stack

- **Framework:** Astro + React + TypeScript (strict)
- **Styling & UI:** Tailwind CSS v4, shadcn/ui-compatible primitives, Lucide React
- **Forms & Validation:** React Hook Form, Zod
- **Backend & Storage:** Supabase (PostgreSQL, Auth, Row Level Security, Storage, Edge Functions)

## Project Structure

```text
basistra-rishi-banshawali/
├── public/                 # Static assets and favicon
├── src/
│   ├── components/         # UI primitives, layout chrome, and domain components
│   ├── constants/          # Route paths and site configuration
│   ├── hooks/              # Reusable React hooks
│   ├── layouts/            # Base, Public, and Admin Astro layouts
│   ├── lib/                # Config/env validation, Supabase client, utilities
│   ├── pages/              # Public and administrative Astro routes
│   ├── schemas/            # Zod validation schemas
│   ├── services/           # Data-access and storage service modules
│   ├── styles/             # Global styles and design tokens
│   └── types/              # TypeScript database and domain types
├── supabase/               # Supabase CLI config, migrations, functions, seed placeholder
└── docs/                   # Architecture, database design, roadmap, open decisions
```

## Getting Started

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env` and fill in your Supabase project values:
   ```env
   PUBLIC_SUPABASE_URL=
   PUBLIC_SUPABASE_PUBLISHABLE_KEY=
   ```
   Never commit `.env` or expose a Supabase service-role/secret key in browser-side code.

3. **Run development server:**
   ```bash
   npm run dev
   ```

4. **Run type checks and production build:**
   ```bash
   npm run check
   npm run build
   ```

## Documentation

- [Architecture](docs/architecture.md)
- [Database Design](docs/database-design.md)
- [Implementation Roadmap](docs/implementation-roadmap.md)
- [Open Decisions](docs/open-decisions.md)
