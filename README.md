# StudySphere – Smart Notes Sharing Platform

StudySphere is a student-powered library for sharing, finding, and discussing course notes. Students can create an account, publish PDF notes, search by title or subject, filter by semester, preview or download a resource, and discuss it with classmates.

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https%3A%2F%2Fgithub.com%2Fvs982790-oss%2FStudySphere)

## Problem statement

Useful class notes are often scattered across group chats, drives, and personal devices. Students can have trouble finding relevant, trustworthy material when they need it. StudySphere gives a college community one searchable space for peer-shared learning resources.

## Objectives

- Make course notes easy to find by subject, title, and semester.
- Give students a straightforward way to contribute PDF resources.
- Keep ownership and account data protected with authentication and server-side authorization.
- Encourage peer learning with comments and download counts.

## Features

- Student registration and login with bcrypt password hashing and MongoDB-backed sessions.
- Responsive student dashboard, profile, and personal posts page.
- PDF upload with extension, MIME type, file signature, and size checks.
- Create, view, edit, and delete notes; only the author can edit or delete their posts.
- Search by title or subject, filter by subject and semester, sort by recent or popular, and paginate results.
- Authenticated PDF download and inline preview, with download counts.
- Comments on notes; a commenter can delete their own comment.
- Trending notes and live community statistics on the landing page.
- Helmet security headers, login/register rate limiting, server validation, and HTTP-only session cookies.

## Technologies

- Node.js, Express.js, EJS
- MongoDB and Mongoose
- Multer, bcrypt, express-session, connect-mongo, dotenv, express-validator, Helmet
- Responsive custom CSS, Bootstrap Icons, Google Fonts

## Project structure

```text
StudySphere/
├── config/              # MongoDB connection
├── controllers/         # Authentication and notes behavior
├── middleware/          # Authentication and PDF upload
├── models/              # User, Post, and Comment schemas
├── routes/              # Main, authentication, and notes routes
├── public/
│   ├── css/             # Responsive design system
│   ├── js/              # Navigation, upload label, confirmations
│   ├── images/
│   └── uploads/         # Private-by-route PDF storage (ignored by Git)
├── utils/
├── views/               # EJS pages and shared partials
├── .env.example
├── app.js
├── package.json
└── server.js
```

## Requirements

- Node.js 18 or newer and npm.
- A running MongoDB instance (local Community Server) or a MongoDB Atlas connection string.

MongoDB is a real application dependency. The app stops with a clear error if it cannot connect; it does not use browser storage or sample records as a substitute.

## Installation and run

From the `StudySphere` directory:

```bash
npm install
cp .env.example .env
```

On Windows PowerShell, use `Copy-Item .env.example .env` for the second command. Edit `.env` and set:

```env
PORT=3000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/studysphere
SESSION_SECRET=replace-this-with-a-random-value-at-least-32-characters-long
MAX_FILE_SIZE_MB=10
```

Start MongoDB locally before starting StudySphere. For MongoDB Community Server, install MongoDB Community Server and MongoDB Shell from [mongodb.com/try/download/community](https://www.mongodb.com/try/download/community), then start the MongoDB service. On Windows, the service is commonly named `MongoDB`; you can start it from Services or with an elevated PowerShell using `Start-Service MongoDB`. Alternatively, create a free MongoDB Atlas cluster and put its connection string in `MONGODB_URI` (replace the username, password, and database name, and allow your development IP in Atlas Network Access).

Start the app:

```bash
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000). Use `npm start` for a regular run. On a deployed site, set `NODE_ENV=production`, use a strong unique `SESSION_SECRET`, and serve over HTTPS.

## Deploy to Render

The included `render.yaml` defines a free Node web service and a `/healthz` health check. Click **Deploy to Render** above to create the Blueprint from this public repository. During setup, provide `MONGODB_URI` for a MongoDB Atlas database; Render generates `SESSION_SECRET` and keeps it outside the repository. Configure Atlas network access for the deployed service as required by your cluster. This public-repository setup uses manual deploys; trigger a new deploy in Render after pushing code changes.

Render's free web service can spin down after inactivity, so its first request after a pause may be slow. Its local filesystem is ephemeral: uploaded PDFs in `public/uploads` can disappear when the service restarts or redeploys. Use persistent file storage before relying on uploads for lasting data.

## Routes

| Page | Route | Access |
| --- | --- | --- |
| Landing page | `/` | Public |
| Register / login | `/register`, `/login` | Public |
| Explore notes | `/notes` | Public |
| Note details | `/notes/:id` | Public |
| Student dashboard | `/dashboard` | Signed in |
| Upload notes | `/notes/new` | Signed in |
| PDF preview/download | `/notes/:id/pdf` | Signed in |
| My posts | `/my-posts` | Signed in |
| Profile | `/profile` | Signed in |

## Validation and manual verification

Run `npm run check` for JavaScript syntax checks. The application should be exercised against a running MongoDB instance: register two student accounts, sign in, upload a real PDF, confirm it appears in Explore and My Posts, edit/delete the owner's note, confirm a second account cannot edit/delete it, add and delete comments as their author, try title/subject/semester filters, and verify a download increments the counter. Uploading a non-PDF or a PDF over the configured limit should be rejected.

## Screenshots

Add screenshots of the landing page, dashboard, and notes library here after running the application.

## Future scope

- Add institution-managed course catalogues and verified campus communities.
- Add moderation and reporting tools for shared resources.
- Add saved notes and richer accessibility controls.
- Consider AI study assistance only when connected to a clearly disclosed, real API.

## Team members

- Add hackathon team member names here.

## GitHub repository

This project is published at [vs982790-oss/StudySphere](https://github.com/vs982790-oss/StudySphere). The `.gitignore` file excludes `.env`, `node_modules`, and uploaded PDFs.
