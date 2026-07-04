# Blog Application — Project Specification

## 1. Overview

A production-grade blogging platform built with Next.js, where users can write, publish, and manage blog posts categorized under topics like Science and Tech. Authenticated users can like and comment on posts, manage their own content, and view other authors' profiles. An admin role has full moderation control over all content and users.

---

## 2. Tech Stack

| Layer | Technology | Notes |
|---|---|---|
| Framework | Next.js (App Router) | Server Components for data fetching, Server Actions for mutations |
| Styling | Tailwind CSS | Utility-first styling |
| UI Components | shadcn/ui | Accessible, composable component primitives |
| Authentication | Auth.js (NextAuth v5) | Credentials provider, database session strategy |
| Database | Neon (Serverless Postgres) | Edge-compatible HTTP driver |
| ORM | Drizzle ORM | Type-safe schema and queries, migrations via drizzle-kit |
| Rich Text Editor | Tiptap | Client component for post authoring |
| Image Storage | Cloudinary | Signed uploads for cover images |
| Email | Resend | Verification emails |
| Password Hashing | argon2 | Used inside the Credentials `authorize()` function |
| Deployment | Vercel | Production hosting |

---

## 3. Architecture

### 3.1 High-level flow

```
Browser
  │
  ▼
Next.js App Router (Vercel)
  ├── Server Components ──► Drizzle ──► Neon Postgres   (reads: posts, comments, categories)
  ├── Server Actions ──────► Drizzle ──► Neon Postgres   (writes: create/edit/delete post, comment, like)
  ├── Auth.js (Credentials + DB sessions) ──► Neon Postgres (users, sessions, verification_tokens)
  ├── Cloudinary (signed upload) ──► image hosting for cover images
  └── Resend ──► verification emails
```

### 3.2 Key architectural decisions

- **Database sessions, not JWT** — every authenticated request re-reads the live user row (role, banned status) from Postgres via the Auth.js adapter, so admin bans/role changes take effect immediately rather than waiting for token expiry.
- **Credentials-only auth** — email + password, with mandatory email verification before a password can be set. No OAuth for now.
- **Public vs gated content** — post listing pages (title + cover image only) are public for SEO/discoverability. Full post body, comments, and user bios require authentication.
- **Server Actions for all mutations** — post CRUD, comment CRUD, like/unlike, profile edits. No custom REST API routes needed for these; Next.js's built-in origin checks cover CSRF protection.
- **Single category per post (many-to-many)** — implemented via `post_categories_link` join table, allowing a post to belong to more than one category if needed, with categories acting as the primary topical classification (Science, Tech, etc.). No tags in v1.
- **Tiptap as a client-island** — the post editor is a `'use client'` component embedded inside an otherwise server-rendered page; content is submitted via a Server Action on save/publish.
- **Cloudinary signed uploads** — the API secret never touches the client; a Server Action generates a signature, and the client uploads directly to Cloudinary.
- **Rate limiting** — applied to signup, login, and comment posting (e.g., via Upstash Redis) since Credentials-only auth makes brute-force protection important.

---

## 4. Database Design

### 4.1 Entity overview

`users` — account + profile + role
`sessions` — active login sessions (Auth.js adapter)
`verification_tokens` — email verification tokens (Auth.js adapter)
`categories` — topic taxonomy (Science, Tech, etc.)
`posts` — blog posts with status lifecycle
`post_categories_link` — many-to-many join between posts and categories
`comments` — flat comments on posts
`likes` — like join table (user × post)

### 4.2 Relationships

- `users` 1───* `posts` (author)
- `users` 1───* `comments` (commenter)
- `users` *───* `posts` via `likes`
- `posts` *───* `categories` via `post_categories_link`
- `posts` 1───* `comments`

### 4.3 Full schema (DDL)

```sql
-- ============ AUTH.JS TABLES ============

CREATE TABLE users (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name           TEXT,
  email          TEXT NOT NULL,
  password_hash  TEXT,
  email_verified TIMESTAMP,
  bio            TEXT,
  image          TEXT,
  role           TEXT NOT NULL DEFAULT 'user',
  banned         BOOLEAN NOT NULL DEFAULT false,
  created_at     TIMESTAMP NOT NULL DEFAULT now(),

  CONSTRAINT users_email_unique UNIQUE (email),
  CONSTRAINT users_role_check CHECK (role IN ('user', 'admin'))
);

CREATE INDEX idx_users_role ON users(role);

CREATE TABLE sessions (
  session_token TEXT PRIMARY KEY,
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires       TIMESTAMP NOT NULL
);

CREATE INDEX idx_sessions_user_id ON sessions(user_id);
CREATE INDEX idx_sessions_expires ON sessions(expires);

CREATE TABLE verification_tokens (
  identifier TEXT NOT NULL,
  token      TEXT NOT NULL,
  expires    TIMESTAMP NOT NULL,

  CONSTRAINT verification_tokens_pkey PRIMARY KEY (identifier, token)
);

CREATE INDEX idx_verification_tokens_expires ON verification_tokens(expires);

-- ============ APP TABLES ============

CREATE TABLE categories (
  id   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL,

  CONSTRAINT categories_name_unique UNIQUE (name),
  CONSTRAINT categories_slug_unique UNIQUE (slug)
);

CREATE TABLE posts (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title        TEXT NOT NULL,
  slug         TEXT NOT NULL,
  content      TEXT NOT NULL,
  cover_image  TEXT,
  status       TEXT NOT NULL DEFAULT 'draft',
  author_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at   TIMESTAMP NOT NULL DEFAULT now(),
  updated_at   TIMESTAMP NOT NULL DEFAULT now(),

  CONSTRAINT posts_slug_unique UNIQUE (slug),
  CONSTRAINT posts_status_check CHECK (status IN ('draft', 'published', 'archived'))
);

CREATE INDEX idx_posts_author_id ON posts(author_id);
CREATE INDEX idx_posts_status ON posts(status);
CREATE INDEX idx_posts_created_at ON posts(created_at DESC);
CREATE INDEX idx_posts_status_created_at ON posts(status, created_at DESC);

CREATE TABLE post_categories_link (
  post_id     UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  category_id UUID NOT NULL REFERENCES categories(id) ON DELETE CASCADE,

  CONSTRAINT post_categories_link_pkey PRIMARY KEY (post_id, category_id)
);

CREATE INDEX idx_post_categories_link_category_id ON post_categories_link(category_id);

CREATE TABLE comments (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content    TEXT NOT NULL,
  post_id    UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMP NOT NULL DEFAULT now(),
  updated_at TIMESTAMP NOT NULL DEFAULT now()
);

CREATE INDEX idx_comments_post_id ON comments(post_id);
CREATE INDEX idx_comments_user_id ON comments(user_id);
CREATE INDEX idx_comments_post_id_created_at ON comments(post_id, created_at ASC);

CREATE TABLE likes (
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  post_id    UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  created_at TIMESTAMP NOT NULL DEFAULT now(),

  CONSTRAINT likes_pkey PRIMARY KEY (user_id, post_id)
);

CREATE INDEX idx_likes_post_id ON likes(post_id);
```

### 4.4 Post status lifecycle

```
draft ──(publish)──► published ──(archive)──► archived
  ▲                       │
  └────(unpublish)────────┘
```

`draft` — only visible to its author and admin.
`published` — visible to all (listing public, full content gated to authenticated users).
`archived` — hidden from everyone except admin (soft-removal without deleting data).

---

## 5. Authorization Rules Summary

| Action | Owner (self) | Other user | Admin |
|---|---|---|---|
| Edit/delete own post | ✅ | ❌ | ✅ |
| Edit/delete own comment | ✅ | ❌ | ✅ |
| Like/unlike a post | ✅ | n/a | ✅ |
| View published post (full) | requires auth | requires auth | ✅ |
| View draft post | ✅ (author) | ❌ | ✅ |
| View archived post | ❌ | ❌ | ✅ |
| Manage categories | ❌ | ❌ | ✅ |
| Ban/unban users | ❌ | ❌ | ✅ |
| Delete any post/comment | ❌ | ❌ | ✅ |

---

## 6. Phase-wise Implementation Plan

### Phase 0 — Project Setup
- Initialize Next.js (App Router) project with TypeScript
- Install and configure Tailwind CSS + shadcn/ui
- Set up Neon Postgres project, get connection string
- Install Drizzle ORM + drizzle-kit, configure `drizzle.config.ts`
- Write schema.ts (all 7 tables) and run first migration
- Set up environment variables (`.env`) for DB, Auth.js secret, Cloudinary, Resend

### Phase 1 — Authentication
- Configure Auth.js v5 with Drizzle adapter, database session strategy
- Build Credentials provider with `authorize()` (argon2 password verification)
- Build signup Server Action (create unverified user + verification token)
- Integrate Resend to send verification emails
- Build verification route/page (mark `email_verified`, allow password set)
- Build login page, session callback exposing `role`/`banned`
- Build middleware to protect authenticated routes
- Manually insert first admin user in Neon

### Phase 2 — Core Post CRUD
- Build category seed data (Science, Tech, etc.)
- Build "Create Post" page with Tiptap editor (client component)
- Implement signed Cloudinary upload flow for cover images
- Build Server Actions: create post (draft), update post, publish post, archive post, delete post
- Build slug generation + uniqueness handling
- Build "My Posts" dashboard (drafts/published/archived tabs) for logged-in users
- Build public post listing page (title + cover image, published only, paginated)
- Build full post detail page (gated behind auth)

### Phase 3 — Comments & Likes
- Build comment Server Actions: create, edit, delete (own comment only)
- Build comment list UI under post detail page
- Build like/unlike Server Action with optimistic UI toggle
- Display like count and comment count on post cards

### Phase 4 — Categories & Discovery
- Build category filter on post listing page
- Build search functionality (title/content)
- Build pagination or infinite scroll on listings

### Phase 5 — User Profiles
- Build public profile page (bio, published posts) — gated behind auth
- Build "edit profile" page (name, bio, avatar via Cloudinary)

### Phase 6 — Admin Panel
- Build admin-only routes (middleware role check)
- Admin: view/delete any post or comment
- Admin: manage categories (create/edit/delete)
- Admin: ban/unban users (also clears their active sessions)
- Admin: view archived posts

### Phase 7 — Production Hardening
- Add rate limiting (Upstash Redis) on signup, login, comment creation
- Add proper error boundaries and loading states across routes
- Add SEO metadata (Open Graph tags, sitemap.xml) for public listing pages
- Add session cleanup job (purge expired sessions/verification tokens)
- Review and test all authorization checks end-to-end
- Set up Vercel deployment, environment variables, and Neon production branch

### Phase 8 — Polish (optional/stretch)
- RSS feed
- View counts per post
- Email notifications (e.g., new comment on your post)
- Soft-delete trail for moderation history

---

## 7. Open Items to Decide During Build

- Teaser vs hard redirect for unauthenticated users clicking a post
- Whether `category_id` selection is required before a post can be published
- Exact rate limit thresholds for login/signup/comments
