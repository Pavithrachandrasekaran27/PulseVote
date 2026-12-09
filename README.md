# PulseVote – Real-Time Polling Application

PulseVote is a real-time polling web application that allows users to create polls, share poll links, and participate in voting. The application displays updated vote counts and percentages automatically without requiring a page refresh.

The project is developed using React, Go (Gin), MongoDB, Redis Pub/Sub, and WebSockets.

## Live Application

- **Frontend:** https://pulsevote-frontend.onrender.com
- **Backend API:** https://pulsevote-backend-djo7.onrender.com
- **GitHub Repository:** https://github.com/Pavithrachandrasekaran27/PulseVote

## Project Overview

PulseVote provides a simple platform for creating and participating in online polls.

Users can register and log in, create polls with multiple options, view available polls, and share individual poll links.

Anyone with a shared poll link can view the poll and its results without logging in. Users must log in before submitting a vote.

The application uses Redis Pub/Sub and WebSockets to deliver real-time voting updates without manually refreshing the page.

## Key Features

- **User Registration:** Create an account using name, email, and password.
- **User Login:** Authenticate using registered credentials.
- **JWT Authentication:** Protect authenticated backend routes.
- **Poll Creation:** Logged-in users can create polls with multiple options.
- **Available Polls:** View existing polls and their results.
- **Poll Sharing:** Copy and share a unique public poll link.
- **Public Poll Access:** View shared polls without logging in.
- **Authenticated Voting:** Users must log in to submit a vote.
- **Duplicate Vote Prevention:** Each registered user can vote only once per poll.
- **Vote Count:** Display the number of votes for each option.
- **Vote Percentage:** Display the percentage distribution of votes.
- **Real-Time Results:** Update voting results without refreshing the page.
- **Poll Management:** Only the poll creator can close or delete their poll.
- **Input Validation:** Validate question length, option length, and number of options.
- **Responsive Interface:** Simple and user-friendly interface.

## Technology Stack

### Frontend
- React.js
- Vite
- JavaScript
- React Router
- HTML5
- CSS3
- WebSocket API

### Backend
- Go (Golang)
- Gin Web Framework
- REST API
- JWT Authentication
- WebSocket

### Database and Real-Time Communication
- MongoDB
- Redis Pub/Sub

### Deployment
- Render

## Application Architecture

PulseVote follows a separate frontend and backend architecture.

- React provides the user interface.
- Go with Gin handles API requests and application logic.
- MongoDB stores user accounts, polls, and vote records.
- Redis Pub/Sub distributes poll creation and voting notifications.
- WebSockets deliver real-time notifications to connected clients.

The frontend communicates with the backend through REST APIs and WebSocket connections.

## Application Workflow

### 1. User Registration and Login

- Users register with their name, email, and password.
- Passwords are hashed using bcrypt before storage.
- Users log in using their registered credentials.
- A JWT token is generated after successful authentication.
- The token is required for protected operations such as poll creation and voting.

### 2. Poll Creation

- Only authenticated users can create polls.
- Each poll contains one question and multiple options.
- The backend validates all poll inputs before saving them in MongoDB.
- Each poll is associated with its creator.
- A Redis notification is published after successful poll creation.

### 3. Poll Input Validation

The application validates poll inputs on the backend before storing them.

| Validation | Limit |
|---|---|
| Question length | Maximum 200 characters |
| Option text length | Maximum 50 characters |
| Minimum options | 2 |
| Maximum options | 6 |
| Question | Cannot be empty |
| Option text | Cannot be empty |
| Option IDs | Must be present and unique |

### 4. Available Polls

- Logged-in users can access the Available Polls page.
- Each poll displays its question and available options.
- Vote counts and percentages are displayed for each option.
- Users can share poll links.
- The poll creator can close or delete their own poll.
- Other users cannot close or delete polls they do not own.

### 5. Poll Sharing and Public Access

- Users can copy a unique public link for each poll.
- The shared link opens the individual public poll page.
- Anyone with the link can view the poll and its current results without logging in.
- Login is required to submit a vote.

### 6. Voting and Duplicate Vote Prevention

- Authenticated users can select one option and submit their vote.
- The backend verifies the user identity and poll details.
- A vote record is stored in MongoDB.
- A unique compound index on `poll_id` and `voter_id` prevents the same user from voting more than once in the same poll.
- Duplicate vote attempts are rejected by the backend.
- The selected option's vote count is incremented in MongoDB.

### 7. Poll Management

- Only the user who created a poll can close or delete it.
- The backend verifies poll ownership before allowing these operations.
- Other authenticated users can view and share the poll but cannot manage it.

### 8. Real-Time Communication

- Redis Pub/Sub distributes notifications when polls are created or votes are submitted.
- WebSocket connections deliver these notifications to connected frontend clients.
- The frontend reloads the relevant poll information after receiving an update.
- Vote counts and percentages update automatically without manually refreshing the page.

## Redis Channels and WebSocket Events

### Redis Channels

| Channel | Purpose |
|---|---|
| `polls` | Notifications when a new poll is created |
| `poll:<pollID>` | Notifications when a vote is submitted for a specific poll |

### WebSocket Events

| Event | Description |
|---|---|
| `poll_created` | A new poll has been created |
| `vote_updated` | A vote has been submitted |

## Authentication and Security

- Passwords are hashed using bcrypt.
- JWT is used for user authentication.
- Protected routes require a valid authentication token.
- Poll creation requires authentication.
- Voting requires authentication.
- MongoDB unique indexing prevents duplicate votes per user and poll.
- Poll ownership is verified before close and delete operations.
- Backend validation is performed before database operations.

## API Endpoints

### Authentication

| Method | Endpoint | Description | Access |
|---|---|---|---|
| POST | `/api/register` | Register a new user | Public |
| POST | `/api/login` | User login | Public |

### Poll Operations

| Method | Endpoint | Description | Access |
|---|---|---|---|
| GET | `/api/polls` | Get all available polls | Public |
| GET | `/api/polls/:id` | Get a specific poll | Public |
| POST | `/api/polls` | Create a poll | JWT Protected |
| POST | `/api/polls/:id/vote` | Submit a vote | JWT Protected |
| PUT | `/api/polls/:id/close` | Close a poll | Creator Only |
| DELETE | `/api/polls/:id` | Delete a poll | Creator Only |

### WebSocket

| Type | Endpoint | Description |
|---|---|---|
| WebSocket | `/ws/polls/:id` | Receive updates for a specific poll |
| WebSocket | `/ws/polls/all` | Receive new poll notifications |

## Database Design

MongoDB is used to store application data.

### Users Collection

Stores registered user information.

- User ID
- Name
- Email
- Hashed Password

### Polls Collection

Stores poll information.

- Poll ID
- Question
- Options
- Option ID
- Option Text
- Vote Count
- Created By
- Created At
- Closed Status

### Votes Collection

Stores individual vote records.

- Poll ID
- Voter ID
- Option ID
- Created At

A unique compound index on `poll_id` and `voter_id` ensures that a user cannot vote more than once in the same poll.

## Project Structure

```text
PulseVote/
├── backend/
│   ├── config/
│   │   ├── database.go
│   │   └── redis.go
│   ├── controllers/
│   │   ├── auth_controller.go
│   │   ├── get_poll_controller.go
│   │   ├── poll_controller.go
│   │   ├── poll_management_controller.go
│   │   ├── vote_controller.go
│   │   └── web_socket_controller.go
│   ├── middleware/
│   │   └── auth.go
│   ├── models/
│   │   ├── poll.go
│   │   └── user.go
│   ├── routes/
│   │   └── routes.go
│   ├── services/
│   ├── go.mod
│   ├── go.sum
│   └── main.go
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── pages/
│   │   │   ├── AvailablePolls.jsx
│   │   │   ├── CreatePoll.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Login.jsx
│   │   │   ├── PublicPoll.jsx
│   │   │   └── Register.jsx
│   │   ├── App.css
│   │   ├── App.jsx
│   │   ├── config.js
│   │   ├── index.css
│   │   └── main.jsx
│   ├── package.json
│   ├── package-lock.json
│   ├── vite.config.js
│   └── index.html
│
└── README.md
```

## Prerequisites

Install the following tools and services:

- Go
- Node.js and npm
- MongoDB
- Redis
- Git
- Visual Studio Code (recommended)

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/Pavithrachandrasekaran27/PulseVote.git
cd PulseVote
```

### 2. Backend Setup

Navigate to the backend folder:

```bash
cd backend
```

Download the Go dependencies:

```bash
go mod download
```

Create a `.env` file inside the backend folder:

```env
PORT=8080
JWT_SECRET=your_secret_key
MONGO_URI=your_mongodb_connection_string
REDIS_URL=your_redis_connection_string
```

Replace the example values with your own valid credentials.

Start the backend:

```bash
go run .
```

The backend runs at:

`http://localhost:8080`

### 3. Frontend Setup

Open another terminal and navigate to the frontend folder:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Start the frontend development server:

```bash
npm run dev
```

The frontend runs at:

`http://localhost:5173`

The frontend configuration uses the local backend during development and the deployed backend in production.

## Environment Variables

| Variable | Description |
|---|---|
| `PORT` | Backend server port |
| `JWT_SECRET` | Secret key used for JWT authentication |
| `MONGO_URI` | MongoDB connection string |
| `REDIS_URL` | Redis connection URL |

**Important:** Do not upload `.env` files, database credentials, Redis credentials, or secret keys to GitHub.

## Deployment

The application is deployed using Render.

- **Frontend:** React application hosted on Render.
- **Backend:** Go API hosted on Render.
- **Database:** MongoDB.
- **Real-Time Messaging:** Redis.

### Frontend Routing

The frontend uses React Router with BrowserRouter.

For direct access to shared poll links on Render, configure the following rewrite rule in the frontend Static Site settings:

| Setting | Value |
|---|---|
| Source | `/*` |
| Destination | `/index.html` |
| Action | Rewrite |

This supports direct access to public poll routes such as `/public-poll/:id`.

## Technical Decisions

### Why React?

React provides reusable components and helps manage interactive user interfaces.

### Why Go and Gin?

Go provides efficient backend execution, while Gin makes REST API development and route handling simple.

### Why MongoDB?

MongoDB stores user accounts, polls, options, and vote records in a flexible document structure.

### Why Redis Pub/Sub?

Redis Pub/Sub distributes poll creation and voting notifications between backend components.

### Why WebSockets?

WebSockets provide real-time communication between the server and connected clients without requiring manual page refreshes.

### Why JWT?

JWT provides token-based authentication and protects routes that require a logged-in user.

## Build and Verification

### Frontend Production Build

Run inside the frontend directory:

```bash
npm run build
```

This creates the production-ready frontend build.

### Backend Package Check

Run inside the backend directory:

```bash
go test ./...
```

This checks the Go packages. The current project does not include dedicated automated test files.

## Future Enhancements

- Add automated unit and integration tests.
- Add poll expiration dates.
- Improve WebSocket authentication.
- Add detailed poll analytics and visualizations.

## Author

**Pavithra Chandrasekaran**

- **GitHub:** https://github.com/Pavithrachandrasekaran27
- **LinkedIn:** https://www.linkedin.com/in/pavithra-chandrasekaran-9754672a7
