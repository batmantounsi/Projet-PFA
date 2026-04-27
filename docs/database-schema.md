# UniPlatform Database Schema

This document describes the Supabase data model used by UniPlatform.

Status: inferred from the application code. The repository currently does not include SQL migrations, so exact SQL types, indexes, triggers, and RLS policies should be verified against the linked Supabase project before production deployment.

## Platform Overview

UniPlatform uses Supabase for:

- PostgreSQL tables in the `public` schema.
- Supabase Auth for user identity.
- Row Level Security for user/admin authorization.
- Supabase Storage for uploaded post/profile assets.
- Supabase Realtime for feed, messaging, jobs, reports, and notifications.
- Supabase Edge Functions for the AI assistant.

## Entity Map

```mermaid
erDiagram
  auth_users ||--|| profiles : owns
  profiles ||--o{ posts : authors
  profiles ||--o{ comments : writes
  posts ||--o{ comments : has
  posts ||--o{ votes : receives
  profiles ||--o{ votes : casts

  profiles ||--o{ reports : authors
  reports ||--o{ report_votes : receives
  profiles ||--o{ report_votes : casts

  profiles ||--o{ pro_posts : authors
  pro_posts ||--o{ pro_votes : receives
  profiles ||--o{ pro_votes : casts

  profiles ||--o{ jobs : posts
  jobs ||--o{ job_applications : receives
  profiles ||--o{ job_applications : submits

  profiles ||--o{ friendships : requester
  profiles ||--o{ friendships : receiver
  profiles ||--o{ direct_chats : participates
  direct_chats ||--o{ direct_messages : contains

  profiles ||--o{ notifications : receives
  profiles ||--o{ verification_requests : requests
  profiles ||--o{ conversations : owns
  conversations ||--o{ messages : contains
```

## Core Identity

### `profiles`

Public application profile linked one-to-one with Supabase Auth users.

Observed columns:

| Column | Purpose |
| --- | --- |
| `id` | Primary key. Matches `auth.users.id`. |
| `full_name` | Display name. |
| `username` | Unique public handle used in profile URLs. |
| `email` | User email, used in admin views. |
| `filiere` | Student field/major. |
| `niveau` | Student level/year. |
| `avatar_url` | Profile image URL. |
| `cover_url` | Profile cover image URL. |
| `role` | Authorization role, expected values include `user` and `admin`. |
| `is_verified` | Whether the user has a verification badge. |
| `xp` | Gamification score. |
| `selected_badge` | Equipped badge id. |
| `banned_until` | Suspension expiration timestamp. |
| `ban_reason` | Admin-provided suspension reason. |
| `ai_credits` | Remaining daily AI assistant credits. |
| `last_credit_reset` | Last date/time AI credits were reset. |
| `subscription_plan` | Billing/subscription tier. |
| `created_at` | Creation timestamp. |

Important relationships:

- `profiles.id` references `auth.users.id`.
- Many feature tables reference `profiles.id` as `author_id`, `user_id`, `requester_id`, `receiver_id`, `actor_id`, or `applicant_id`.

RLS intent:

- Users can read public profile data.
- Users can update only their own editable profile fields.
- Admin users can update moderation fields such as `role`, `banned_until`, `ban_reason`, and `is_verified`.

## Campus Feed

### `posts`

Global student feed posts.

Observed columns:

| Column | Purpose |
| --- | --- |
| `id` | Primary key. |
| `author_id` | Author profile id. |
| `title` | Required post title/question. |
| `content` | Optional body text. |
| `file_url` | Optional uploaded image/PDF URL. |
| `reposted_by` | Array of profile ids that reposted the post. |
| `created_at` | Creation timestamp. |

### `comments`

Comments attached to standard feed posts.

Observed columns:

| Column | Purpose |
| --- | --- |
| `id` | Primary key. |
| `post_id` | Parent post id. |
| `author_id` | Comment author profile id. |
| `content` | Comment body. |
| `created_at` | Creation timestamp. |

### `votes`

Upvote/downvote records for standard feed posts.

Observed columns:

| Column | Purpose |
| --- | --- |
| `post_id` | Voted post id. |
| `user_id` | Voting profile id. |
| `vote_type` | Numeric vote, typically `1` or `-1`. |

Suggested constraint:

- Unique pair: (`post_id`, `user_id`).

### `post_files`

This name appears both as a Supabase Storage bucket and as an app table reference. In current app code, uploads use the Storage bucket directly.

Storage path pattern:

```text
{user.id}/{random-file-name}.{extension}
```

Allowed uploads in UI:

- Images.
- PDF files.

## Campus Radar

### `reports`

Campus incident reports.

Observed columns:

| Column | Purpose |
| --- | --- |
| `id` | Primary key. |
| `author_id` | Reporting profile id. |
| `type` | Incident category. |
| `title` | Short incident title. |
| `description` | Incident details. |
| `created_at` | Creation timestamp. |

Observed report categories:

- `Hardware Failure`
- `Teacher Absence`
- `Campus Issue`
- `Other`

### `report_votes`

Community verification votes for reports.

Observed columns:

| Column | Purpose |
| --- | --- |
| `report_id` | Report id. |
| `user_id` | Voting profile id. |
| `vote_type` | Boolean vote: `true` for yes, `false` for no. |

Suggested constraint:

- Unique pair: (`report_id`, `user_id`).

## Social Graph and Messaging

### `friendships`

Friend requests and accepted relationships.

Observed columns:

| Column | Purpose |
| --- | --- |
| `id` | Primary key. |
| `requester_id` | Profile that sent the request. |
| `receiver_id` | Profile that received the request. |
| `status` | Relationship state, observed value: `accepted`; pending is implied for new inserts. |
| `created_at` | Creation timestamp. |

Suggested constraint:

- Unique pair: (`requester_id`, `receiver_id`).

### `direct_chats`

One-to-one chat container.

Observed columns:

| Column | Purpose |
| --- | --- |
| `id` | Primary key. |
| `user1_id` | First participant profile id. |
| `user2_id` | Second participant profile id. |
| `last_message` | Preview text for chat list/navbar. |
| `updated_at` | Last activity timestamp. |
| `created_at` | Creation timestamp. |

### `direct_messages`

Messages inside a direct chat.

Observed columns:

| Column | Purpose |
| --- | --- |
| `id` | Primary key. |
| `chat_id` | Parent direct chat id. |
| `sender_id` | Sender profile id. |
| `content` | Message body. |
| `is_read` | Read status for the receiver. |
| `created_at` | Creation timestamp. |

## AI Assistant

### `conversations`

AI chat sessions.

Observed columns:

| Column | Purpose |
| --- | --- |
| `id` | Primary key. |
| `user_id` | Owning profile id. |
| `title` | Conversation title. |
| `updated_at` | Last activity timestamp. |
| `created_at` | Creation timestamp. |

### `messages`

Messages inside AI conversations.

Observed columns:

| Column | Purpose |
| --- | --- |
| `id` | Primary key. |
| `conversation_id` | Parent AI conversation id. |
| `role` | Message role, likely `user` or `assistant`. |
| `content` | Message content. |
| `created_at` | Creation timestamp. |

Edge Function:

- `supabase/functions/chat`
- Reads `profiles.ai_credits` and `profiles.last_credit_reset`.
- Reads recent `reports` as campus context.
- Calls the Groq chat completion API.
- Deducts one AI credit per successful request.

## Freelance Space

### `jobs`

Freelance missions posted by students/clients.

Observed columns:

| Column | Purpose |
| --- | --- |
| `id` | Primary key. |
| `author_id` | Job poster profile id. |
| `title` | Mission title. |
| `description` | Mission description. |
| `category` | Mission category. |
| `budget` | Mission budget. |
| `deadline` | Mission deadline. |
| `status` | Job lifecycle status. |
| `created_at` | Creation timestamp. |

### `job_applications`

Applications submitted for freelance jobs.

Observed columns:

| Column | Purpose |
| --- | --- |
| `id` | Primary key. |
| `job_id` | Target job id. |
| `applicant_id` | Applicant profile id. |
| `proposal` | Applicant proposal text. |
| `status` | Application status. |
| `created_at` | Creation timestamp. |

Suggested constraint:

- Unique pair: (`job_id`, `applicant_id`).

### `pro_posts`

Professional/freelance hub posts.

Observed columns:

| Column | Purpose |
| --- | --- |
| `id` | Primary key. |
| `author_id` | Author profile id. |
| `content` | Post content. |
| `reposted_by` | Array of profile ids that reposted the post. |
| `created_at` | Creation timestamp. |

### `pro_votes`

Votes for freelance hub posts.

Observed columns:

| Column | Purpose |
| --- | --- |
| `post_id` | Pro post id. |
| `user_id` | Voting profile id. |
| `vote_type` | Numeric vote, typically `1` or `-1`. |

Suggested constraint:

- Unique pair: (`post_id`, `user_id`).

### `pro_comments`

Referenced by the UI as comment count data for `pro_posts`.

Expected columns:

| Column | Purpose |
| --- | --- |
| `id` | Primary key. |
| `post_id` | Parent pro post id. |
| `author_id` | Comment author profile id. |
| `content` | Comment body. |
| `created_at` | Creation timestamp. |

## Admin and Moderation

### `verification_requests`

Requests for the public verification badge.

Observed columns:

| Column | Purpose |
| --- | --- |
| `id` | Primary key. |
| `user_id` | Requesting profile id. |
| `reason` | User-provided justification. |
| `status` | Request status: `pending`, `approved`, or `rejected`. |
| `created_at` | Creation timestamp. |

### `release_notes`

Admin-managed update notes shown to users.

Observed columns:

| Column | Purpose |
| --- | --- |
| `id` | Primary key. |
| `version` | Release version. |
| `title` | Release title. |
| `content` | Release details. |
| `is_published` | Whether the note is visible to users. |
| `created_at` | Creation timestamp. |

### `notifications`

Navbar notifications.

Observed columns:

| Column | Purpose |
| --- | --- |
| `id` | Primary key. |
| `user_id` | Notification recipient profile id. |
| `actor_id` | Profile that caused the event. |
| `type` | Notification event type. |
| `is_read` | Read/unread status. |
| `created_at` | Creation timestamp. |

## RPC Functions

### `increment_xp(user_id, amount)`

Increments a user's XP after actions such as creating posts, reports, freelance posts, jobs, and comments.

### `toggle_standard_repost(p_post_id, p_user_id)`

Toggles repost state for standard feed posts by updating `posts.reposted_by`.

### `toggle_repost(p_post_id, p_user_id)`

Toggles repost state for professional/freelance posts by updating `pro_posts.reposted_by`.

## Storage Buckets

### `post_files`

Used for post attachments and profile/cover uploads.

Observed access:

- Upload from authenticated users.
- Public URL retrieval through `getPublicUrl`.
- Object path begins with the authenticated user's id.

Recommended policy:

- Authenticated users can upload into their own `{user.id}/` prefix.
- Public read is allowed only if all uploaded content is intended to be public.
- Users can delete/update only objects inside their own prefix.

## Realtime Channels

| Channel | Purpose |
| --- | --- |
| `global_feed_channel` | Live updates for posts, votes, comments, reports, and report votes. |
| `navbar_notifications` | Live notification count/list refresh. |
| `navbar_messages` | Live unread message count refresh. |
| `my-jobs` | Live client dashboard updates for jobs and applications. |
| `pro-hub` | Live updates for professional posts and votes. |
| `admin-logs` | Admin-side activity feed for new jobs. |

## RLS Policy Checklist

Recommended rules to verify in Supabase:

- `profiles`: public read of safe fields; users update themselves; admins can moderate.
- `posts`, `comments`, `reports`, `pro_posts`, `jobs`: authenticated users can create; authors can update/delete their own rows; admins can delete/moderate.
- `votes`, `report_votes`, `pro_votes`: authenticated users can create/update/delete only their own vote; unique row per user and target.
- `friendships`: participants can read and manage their own friendship rows.
- `direct_chats`, `direct_messages`: only chat participants can read/insert/update relevant rows.
- `conversations`, `messages`: only the owner can read and write their own AI conversation data.
- `job_applications`: applicants can create/read their own applications; job authors can read and update applications for their jobs.
- `verification_requests`: users can create/cancel their own request; admins can approve/reject.
- `release_notes`: everyone can read published notes; admins can create/update/delete.
- `notifications`: users can read/update their own notifications; trusted triggers/admin logic should create them.

## Migration Gap

The next backend hardening step is to export this inferred schema into Supabase migrations:

```bash
supabase db pull
```

Then commit the generated SQL under `supabase/migrations/` so the database can be recreated from the repository.
