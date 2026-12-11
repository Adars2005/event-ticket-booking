# Event Ticket Booking System

A full-stack, test-driven event ticket booking application built for the Incubyte assessment.

> **Status:** Phase 0 — scaffolding complete. The sections below are filled in as the project is built.

## Overview

Users can browse upcoming events, search and filter them, book tickets, and manage their bookings.
Administrators can create, update, and delete events and add seats. The backend exposes a REST API
secured with JWT; the frontend is a responsive React single-page application.

## Tech Stack

| Layer | Technology |
| --- | --- |
| Backend | Node.js + TypeScript + Express |
| Database | SQLite (persistent file, via Node's built-in `node:sqlite`) |
| Auth | JWT + bcryptjs |
| Validation | Zod |
| Testing | Vitest + Supertest (unit, integration, E2E) |
| Frontend | React + TypeScript + Vite + Tailwind CSS + React Router |

## Local Setup

### Backend

```bash
cd backend
npm install
npm run dev        # http://localhost:4000
npm test           # unit + integration tests
npm run test:coverage
```

### Frontend

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173
```

## Screenshots

_To be added in Phase 5._

## My AI Usage

_To be completed in Phase 5: tools used, how they were used, and reflection._

## Test Report

_To be added in Phase 5._
