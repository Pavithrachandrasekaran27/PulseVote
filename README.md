# PulseVote – Real-Time Poll Voting Application

## Project Overview

PulseVote is a real-time poll voting application that allows users to create polls, share them with others, and collect votes. The application displays live voting results without requiring users to refresh the page.

The project is developed using React.js for the frontend, Go with Gin for the backend, MongoDB for database storage, and Redis Pub/Sub with WebSockets for real-time updates.

## Live Application

- **Frontend:** [PulseVote Live Website](https://pulsevote-frontend.onrender.com)
- **Backend:** [PulseVote Backend](https://pulsevote-backend-djo7.onrender.com)
- **GitHub Repository:** [PulseVote Repository](https://github.com/Pavithrachandrasekaran27/PulseVote)

## Features

- User registration and login.
- JWT-based authentication.
- Create polls with questions and voting options.
- Each poll supports a minimum of 2 and a maximum of 5 options.
- Poll questions support up to 200 characters.
- Each poll option supports up to 25 characters.
- View available polls.
- Share public poll links.
- Vote through public poll links.
- View live voting results without refreshing the page.
- WebSocket-based real-time communication.
- Redis Pub/Sub for broadcasting poll updates.
- Duplicate voting prevention.
- Poll creators can close or delete their own polls.
- Backend input validation.

## Technology Stack

### Frontend
- React.js
- Vite
- JavaScript
- HTML
- CSS
- React Router

### Backend
- Go (Golang)
- Gin Framework
- REST API
- JWT Authentication
- WebSockets

### Database and Real-Time Communication
- MongoDB
- Redis
- Redis Pub/Sub

### Deployment
- GitHub
- Render

## Project Structure

```text
PulseVote/
│
├── backend/
│   ├── config/
│   │   ├── database.go
│   │   └── redis.go
│   │
│   ├── controllers/
│   │   ├── auth_controller.go
│   │   ├── get_poll_controller.go
│   │   ├── poll_controller.go
│   │   ├── vote_controller.go
│   │   └── web_socket_controller.go
│   │
│   ├── middleware/
│   │   └── auth.go
│   │
│   ├── models/
│   │   ├── poll.go
│   │   └── user.go
│   │
│   ├── routes/
│   │   └── routes.go
│   │
│   ├── .env
│   ├── .gitignore
│   ├── go.mod
│   └── main.go
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── pages/
│   │   ├── App.jsx
│   │   ├── config.js
│   │   └── main.jsx
│   │
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
│
└── README.md
```

## Input Validation

| Input | Validation |
|---|---|
| Poll Question | Required, maximum 200 characters |
| Poll Options | Minimum 2 and maximum 5 options |
| Option Text | Required, maximum 25 characters |
| Option IDs | Must be present and unique |

## Application Workflow

1. Users register or log in to the application.
2. After login, users access the dashboard.
3. Users create a poll by entering a question and voting options.
4. Created polls are displayed in the Available Polls section.
5. Users share the public poll link with others.
6. Participants open the public link and submit their votes.
7. The backend validates and stores voting information in MongoDB.
8. Redis Pub/Sub broadcasts poll update notifications.
9. WebSockets deliver updates to connected clients.
10. Voting results update automatically without refreshing the page.

## Real-Time Communication

PulseVote uses WebSockets and Redis Pub/Sub to provide real-time voting updates.

- MongoDB stores poll and voting information.
- Redis Pub/Sub broadcasts poll update notifications.
- WebSockets send updates to connected clients.
- The frontend automatically updates displayed voting results.

## Local Setup

### Prerequisites

- Node.js and npm
- Go
- MongoDB
- Redis
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/Pavithrachandrasekaran27/PulseVote.git
cd PulseVote
```

### 2. Run the Backend

```bash
cd backend
go mod download
go run main.go
```

Configure the required MongoDB, Redis, and JWT environment variables before starting the backend.

### 3. Run the Frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the local frontend URL shown in the terminal, usually:

```text
http://localhost:5173
```

## Build and Verification

### Frontend Build

```bash
cd frontend
npm run build
```

### Backend Compilation Check

```bash
cd backend
go test ./...
```

## Deployment

The frontend and backend are deployed separately using Render.

- Frontend: https://pulsevote-frontend.onrender.com
- Backend: https://pulsevote-backend-djo7.onrender.com

The frontend communicates with the deployed backend through API requests and WebSocket connections.

## Conclusion

PulseVote provides a real-time polling experience where users can create polls, share them, participate in voting, and view updated results instantly.

The application demonstrates frontend development, backend API development, database integration, authentication, and real-time communication using React, Go, MongoDB, Redis, and WebSockets.

