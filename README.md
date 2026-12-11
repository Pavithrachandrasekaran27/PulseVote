# PulseVote – Real-Time Poll Voting Application

## Project Overview

PulseVote is a real-time poll voting application developed using React, Go (Gin), MongoDB, Redis Pub/Sub, and WebSockets.

Users can create polls, share poll links, and vote. The application updates poll results automatically without requiring a page refresh.

## Live Application

- **Frontend:** https://pulsevote-frontend.onrender.com
- **Backend:** https://pulsevote-backend-djo7.onrender.com
- **GitHub:** https://github.com/Pavithrachandrasekaran27/PulseVote

## Main Requirements and Features

### 1. Real-Time Voting Results

- Users can create polls and share public poll links.
- Other users can open the shared poll link and participate in voting after login.
- Redis Pub/Sub and WebSockets are used to communicate voting updates.
- Poll results update automatically without refreshing the page.
- Live results can be viewed in two browser windows.

### 2. Duplicate Vote Prevention

- Each registered user can vote only once per poll.
- MongoDB uses a unique compound index on `poll_id` and `voter_id`.
- Duplicate voting attempts are rejected by the backend.

### 3. Poll Management

- Only the poll creator can close their poll.
- Only the poll creator can delete their poll.
- The backend verifies poll ownership before allowing these operations.
- Other users cannot close or delete polls created by someone else.

### 4. Input Validation

The backend validates poll details before saving them to MongoDB.

| Validation | Limit |
|---|---|
| Question length | Maximum 200 characters |
| Option text length | Maximum 50 characters |
| Minimum options | 2 |
| Maximum options | 6 |
| Empty question | Not allowed |
| Empty option | Not allowed |

## Technology Stack

**Frontend**
- React.js
- JavaScript
- Vite
- React Router DOM
- HTML and CSS

**Backend**
- Go (Golang)
- Gin Framework
- REST API
- JWT Authentication
- WebSockets

**Database and Real-Time Communication**
- MongoDB
- Redis Pub/Sub

**Deployment**
- Render

## How the Application Works

1. A user registers and logs in.
2. The user creates a poll with a question and options.
3. The backend validates the poll details and stores the poll in MongoDB.
4. The poll creator shares the public poll link.
5. Another registered user opens the link and submits a vote.
6. The backend prevents duplicate votes and updates the poll results.
7. Redis Pub/Sub and WebSockets communicate the updates to connected clients.
8. The results update automatically without a page refresh.

## Project Structure

```text
PulseVote/
│
├── .gitignore
├── README.md
│
├── backend/
│   ├── config/
│   │   ├── database.go
│   │   └── redis.go
│   │
│   ├── controllers/
│   │   ├── auth_controller.go
│   │   ├── get_poll_controller.go
│   │   ├── password_reset_controller.go
│   │   ├── poll_controller.go
│   │   ├── poll_management_controller.go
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
│   ├── gitignore
│   ├── go.mod
│   ├── go.sum
│   └── main.go
│
└── frontend/
    ├── public/
    │   ├── favicon.svg
    │   └── icons.svg
    │
    ├── src/
    │   ├── assets/
    │   │   ├── hero.png
    │   │   ├── react.svg
    │   │   └── vite.svg
    │   │
    │   ├── pages/
    │   │   ├── AvailablePolls.jsx
    │   │   ├── CreatePoll.jsx
    │   │   ├── Dashboard.jsx
    │   │   ├── ForgotPassword.jsx
    │   │   ├── Login.jsx
    │   │   ├── PublicPoll.jsx
    │   │   ├── Register.jsx
    │   │   └── ResetPassword.jsx
    │   │
    │   ├── App.css
    │   ├── App.jsx
    │   ├── config.js
    │   ├── index.css
    │   └── main.jsx
    │
    ├── .gitignore
    ├── README.md
    ├── eslint.config.js
    ├── index.html
    ├── package-lock.json
    ├── package.json
    └── vite.config.js
```

## Installation and Setup

### Backend Setup

Open a terminal and run:

```bash
cd backend
go mod download
```

Create a `.env` file inside the backend folder with the following variables:

```env
PORT=8080
JWT_SECRET=your_secret_key
MONGO_URI=your_mongodb_connection_string
REDIS_URL=your_redis_connection_string
```

Start the backend:

```bash
go run .
```

### Frontend Setup

Open another terminal and run:

```bash
cd frontend
npm install
npm run dev
```

The frontend development server runs at:

`http://localhost:5173`

The backend runs at:

`http://localhost:8080`

For local development, configure the frontend API and WebSocket URLs in `src/config.js` to use the local backend.

## Verification Commands

Backend:

```bash
go test ./...
```

Frontend:

```bash
npm run build
```

## Author

**Pavithra Chandrasekaran**

- **GitHub:** https://github.com/Pavithrachandrasekaran27
- **LinkedIn:** https://www.linkedin.com/in/pavithra-chandrasekaran-9754672a7
