## About

This repository contains my learning journey in fullstack development. I am currently learning and practicing various web development technologies to become a fullstack developer.

---

💻 **Full Stack Development - JOVAC Internship**

> **Internship Duration:** June 10, 2025 – November 2025  
> **Organized by:** CEA Department, GLA University  
> **Training Partner:** Coding Blocks

---

## 📌 Overview

This repository contains all the code, assignments, and project work completed as part of the **Full Stack Development Internship (JOVAC)**. The training focuses on building web applications using modern frontend and backend technologies.

---

## 📅 Timeline

- **Training Phase:** June 10 – July 31  
- **Project Phase:** August – November

---

## 📂 Repository Structure

- `Basic_170525/`, `Basic_150625/`, `Basic_160625/`, `basic_180625/`, `Basic_190625/` — Early HTML & JavaScript practice scripts and exercises
- `Basicjs_200625/`, `Basicjs_210625/`, `Basicjs_220625/`, `Basicjs_230625/` — Core JavaScript practice modules
- `assinment/assinment 3/`, `assinment/assinment 4/` — Internship assignments (including DOM & event bubbling exercises)
- `miniproject1/` — **GitHub Profile Viewer** React application (`Vite` + `React`, frontend-only)

---

## 🚀 Mini Project 1: GitHub Profile Viewer (`miniproject1/`)

A responsive **React + Vite** frontend web application that fetches and visualizes public GitHub user data directly from the GitHub REST API (`api.github.com`).

### Features
- **Profile Overview:** Displays avatar, name, username, bio, email, location, clickable blog/website link, company, followers/following counts, public repos & gists, hireable status, joined/last active dates, user type, and Twitter/X link.
- **Quick Actions & Bookmarks:** Direct **Open on GitHub** link, **Copy Username** button, and **Bookmarked Profiles** persisted in `localStorage`.
- **Repository Analytics:** Summarizes loaded repositories, total stars, total forks, and top languages with a stacked distribution bar and legend.
- **Repository Filtering & Sorting:** Search repositories by name/description/language, filter by language, and sort by recently updated, most stars, most forks, or name (A–Z).
- **Rich Repository Cards:** Shows stars, forks, license (`spdx_id`), last updated date, fork/archived badges, and homepage links.
- **Organizations & Recent Activity Tabs:** Lazy-loads public organizations and recent public events on demand with in-memory session caching.
- **UX & Persistence:** Dark/Light theme toggle and recent search history persisted in `localStorage`, sample user chips (`octocat`, `torvalds`, `gaearon`), shareable `?user=<username>` query parameter support, request cancellation, and GitHub API rate-limit/error feedback.

### How to Run
```bash
cd miniproject1
npm install
npm run dev
```
To create a production build:
```bash
npm run build
```

---

## 🛠️ Tech Stack Covered

### Frontend
- HTML, CSS, JavaScript
- Bootstrap / Tailwind CSS
- React.js

### Backend
- Node.js
- Express.js
- MongoDB / MySQL

### Tools
- Git & GitHub
- VS Code
- Postman
- Deployment: Netlify / Vercel / Render / Railway
