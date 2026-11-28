PulseVote – Real-Time Polling Application

PulseVote is a real-time polling application that allows users to create polls, share them with others, and collect votes. Users can view poll results as they update live without refreshing the page.

Live Application

- Frontend: https://pulsevote-frontend.onrender.com
- Backend API: https://pulsevote-backend-djo7.onrender.com
- GitHub Repository: https://github.com/Pavithrachandrasekaran27/PulseVote

Technologies Used

Frontend

- React.js
- Vite
- JavaScript
- HTML and CSS
- WebSocket

Backend

- Go
- Gin Framework
- JWT Authentication
- WebSocket

Database and Real-Time Communication

- MongoDB – Stores application data, users, polls, and votes.
- Redis – Supports real-time communication and poll updates.

Features

- User registration and login.
- JWT-based authentication.
- Create polls with multiple options.
- View available polls.
- Share polls using a public link.
- Allow users to vote through the public poll page.
- Display poll results.
- Receive live poll updates without refreshing the page.

Project Structure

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
│   └── .env
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   └── config.js
│   ├── package.json
│   └── .env
│
└── README.md

Note: This is a representative structure. Keep the folder names aligned with the actual files in your repository.

Installation and Setup

Prerequisites

Install the following:

- Go
- Node.js and npm
- MongoDB
- Redis
- Git

1. Clone the Repository

git clone https://github.com/Pavithrachandrasekaran27/PulseVote.git
cd PulseVote

2. Backend Setup

Open a terminal:

cd backend
go mod download

Create a ".env" file inside the backend folder and configure:

PORT=8080
JWT_SECRET=your_secret_key
MONGO_URI=your_mongodb_connection_string
REDIS_URL=your_redis_connection_string

Replace the placeholder values with your own configuration. Do not upload secret values to GitHub.

Start the backend:

go run main.go

3. Frontend Setup

Open another terminal:

cd frontend
npm install
npm run dev

Open the local frontend URL displayed in the terminal, usually:

http://localhost:5173

Real-Time Functionality

PulseVote uses WebSocket connections to receive live poll updates.

When a user votes, the backend processes the vote and updates the poll results. Redis supports the real-time update mechanism, and connected clients receive updates through WebSocket without manually refreshing the page.

Application Workflow

1. A user registers or logs in.
2. The authenticated user creates a poll.
3. The application generates a shareable public poll link.
4. Other users open the link and submit their votes.
5. Poll results are updated and displayed in real time.

Deployment

The application is deployed using Render.

- Frontend: https://pulsevote-frontend.onrender.com
- Backend: https://pulsevote-backend-djo7.onrender.com

The backend connects to MongoDB and Redis using environment variables configured in the deployment settings.

Future Improvements

- Additional poll management features.
- Enhanced poll analytics.
- Improved user interface and accessibility.

---

Developed as part of the GUVI internship assignment.
