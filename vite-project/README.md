# Secure Assessment System

A production-ready secure assessment platform featuring a React + TypeScript frontend and a Node.js + Express backend.

## Features

- **Secure Timer**: Server-synchronized countdown, resistant to client-side manipulation.
- **Browser Enforcement**: Monitoring for tab switching, window blur, and unauthorized actions.
- **Unified Logging**: Centralized logging system with offline support and batching.
- **State Management**: Robust Redux Toolkit implementation for attempt lifecycle.

## Project Structure

The repository consists of two main directories:

- `backend/`: Node.js + Express API server
- `vite-project/`: React + TypeScript frontend application

## Prerequisites

- **Node.js**: v18 or higher recommended
- **npm**: v9 or higher

## Getting Started

To run the full application, you need to start both the backend and frontend servers.

### 1. Backend Setup

Open a terminal and navigate to the backend directory:

```bash
cd backend
```

Install dependencies:

```bash
npm install
```

Create a `.env` file in the `backend` directory (if not present) with the following default values:

```env
PORT=3001
CORS_ORIGIN=http://localhost:5173
DEFAULT_DURATION_MINUTES=60
RED_FLAG_THRESHOLD=10
NODE_ENV=development
```

Start the backend server:

```bash
npm run dev
```

The server will start at `http://localhost:3001`.

### 2. Frontend Setup

Open a **new** terminal window and navigate to the frontend directory:

```bash
cd vite-project
```

Install dependencies:

```bash
npm install
```

Create a `.env` file in the `vite-project` directory ensuring it points to your local backend:

```env
VITE_API_URL=http://localhost:3001/api
```

Start the development server:

```bash
npm run dev
```

The application will be available at `http://localhost:5173`.

## simultaneous Execution

For a complete development environment, ensure **both** terminals are running:

1. Terminal 1: `npm run dev` in `backend/`
2. Terminal 2: `npm run dev` in `vite-project/`

## Production Build

To build the frontend for production:

```bash
cd vite-project
npm run build
```

This will generate a `dist` folder containing the static assets.
