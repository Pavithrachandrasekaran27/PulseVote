# PulseVote – Real-Time Polling Application

A full-stack real-time polling platform built with **React, Go (Gin), MongoDB, and Redis**. PulseVote enables users to create polls, participate in voting, and view live results without refreshing the page.

## 🚀 Features

- **User Authentication:** User registration and login.
- **Create Polls:** Create polls with a question and multiple options.
- **Live Voting:** Allow users to vote on available polls.
- **Real-Time Results:** Automatically synchronize voting results without page refresh.
- **Live Poll Updates:** Newly created polls appear automatically for connected users.
- **Data Persistence:** Store user accounts, polls, and voting results in MongoDB.
- **Redis Pub/Sub:** Handle real-time event notifications.
- **WebSocket Communication:** Deliver live updates to connected clients.

## 🛠️ Technologies Used

### Frontend
- React.js
- JavaScript
- HTML5
- CSS3
- Vite

### Backend
- Go (Golang)
- Gin Framework
- REST API
- WebSockets

### Database and Real-Time Communication
- MongoDB
- Redis
- Redis Pub/Sub

### Tools
- Visual Studio Code
- Git
- GitHub

## 📁 Project Structure

```text
PulseVote/
│
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── main.go
│   ├── go.mod
│   └── go.sum
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── pages/
│   │   ├── assets/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── index.css
│   │   └── config.js
│   ├── package.json
│   └── vite.config.js
│
├── .gitignore
└── README.md
```

## ⚙️ Installation and Setup

### Prerequisites

Install the following before running the project:

- Go
- Node.js and npm
- MongoDB
- Redis
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/Pavithrachandrasekaran27/PulseVote.git
cd PulseVote
```

### 2. Backend Setup

Open a terminal:

```bash
cd backend
go mod download
```

Configure the MongoDB connection, Redis connection, and required application secrets using the environment variables expected by the backend configuration.

Start the backend:

```bash
go run main.go
```

Backend runs at:

```text
http://localhost:8080
```

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at:

```text
http://localhost:5173
```

## 🔄 Real-Time Architecture

PulseVote uses Redis Pub/Sub and WebSockets to provide real-time updates.

1. A user creates a poll.
2. Poll information is stored in MongoDB.
3. The backend publishes a poll creation event through Redis.
4. Connected clients receive the event through WebSockets.
5. The frontend refreshes the poll list automatically.

For voting:

1. A user selects an option and submits a vote.
2. The backend updates the vote count in MongoDB.
3. Redis publishes a voting update.
4. WebSocket connections notify the connected clients.
5. The frontend displays the updated results without requiring a manual refresh.

## 🗄️ Database

MongoDB stores:

- User information
- Poll questions
- Poll options
- Voting counts
- Poll creator information

Redis is used for real-time event communication through Pub/Sub.

## 🎯 Project Objective

The main objective of PulseVote is to provide a simple and responsive real-time polling experience using modern full-stack technologies. The application demonstrates frontend development, backend API integration, database management, authentication, and real-time communication.

## 👩‍💻 Developer

**Pavithra Chandrasekaran**

GitHub: [Pavithrachandrasekaran27](https://github.com/Pavithrachandrasekaran27)

---

*Developed as part of the GUVI Developer Internship Assignment.*
