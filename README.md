# 🎓 UniPlatform | Campus Radar

> The ultimate real-time community hub built for the students of FSM (Faculté des Sciences de Monastir). Share resources, report campus issues, and connect with peers in real-time.

---

## ✨ Features Built So Far

### 🏃‍♂️ Sprints 1 & 2: Core Foundation & Identity
* **Secure Authentication:** End-to-end user registration and login powered by Supabase Auth.
* **Student Profiles:** Custom user profiles tracking student details (`Prénom`, `Nom`, `Filière`, and `Niveau`).
* **Clean Data Architecture:** Optimized relational database linking hidden Auth users to public student profiles.

### 🚀 Sprint 3 (Current Phase): Community & Command
* **Real-Time Global Feed:** * Share posts, ask questions, and attach PDF documents (Supabase Storage).
    * Live Upvote/Downvote system.
    * Expandable comment sections.
    * Instant feed updates via Supabase Realtime Channels (`global_feed_channel`).
* **Campus Radar (Incident Reporting):**
    * Dedicated "Smart Compose" box for reporting campus issues (Hardware Failure, Teacher Absence, Campus issue, Other).
    * **Community Verification Widget:** Students vote `YES` or `NO` to verify active reports, complete with dynamic progress bars.
* **Admin Command Center:**
    * Secure Route protection via Database Role-Based Access Control (RBAC).
    * Real-time dashboard to monitor and permanently delete resolved/spam incidents.
    * Dynamic category filtering and active incident counters.
    * Sleek sidebar layout with scalable tab navigation.

---

## 💻 Tech Stack

* **Frontend:** React.js, React Router
* **Styling:** Tailwind CSS (Dark/Light Mode integrated)
* **Backend as a Service (BaaS):** Supabase
    * **Database:** PostgreSQL (with strict Row Level Security policies)
    * **Auth:** Email/Password authentication & User Metadata
    * **Storage:** Secure bucket for PDF attachments
    * **Realtime:** WebSockets for instant UI updates

---

## 🛠️ Getting Started

### Prerequisites
Make sure you have Node.js installed on your machine. You will also need a Supabase account to link the backend.

### Installation

1. **Clone the repository:**
   ```bash
   git clone [https://github.com/your-username/uniplatform.git](https://github.com/your-username/uniplatform.git)
   cd uniplatform
   ```
Install dependencies:

    ```bash
    npm install
    ```
2. **Set up Environment Variables:**
Create a .env file in the root directory and add your Supabase credentials:

```
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```
3. **Run the development server:**

    ```bash
    npm run dev
    ```
🗺️ Roadmap
[x] Sprint 1: UI Setup & Database Schema Initialization

[x] Sprint 2: Authentication, User Profiles, and RLS Security

[x] Sprint 3 (Part 1): Real-time Feed, Campus Radar, and Admin Dashboard

[ ] Sprint 3 (Part 2): The Freelance Space (Student Job Board)

[ ] Sprint 4: AI , User Account Moderation (Admin side) & Final Polish