# **PulseVote – Real-Time Polling Application**

PulseVote is a real-time polling web application that allows users to create polls, share them with others, and vote on available options. The application uses WebSockets and Redis Pub/Sub to deliver live notifications when polls are created or votes are submitted.

## **Live Application**

- **Frontend:** [https://pulsevote-frontend.onrender.com](https://pulsevote-frontend.onrender.com?utm_source=chatgpt.com)
- **Backend API:** [https://pulsevote-backend-djo7.onrender.com](https://pulsevote-backend-djo7.onrender.com?utm_source=chatgpt.com)
- **GitHub Repository:** [https://github.com/Pavithrachandrasekaran27/PulseVote](https://github.com/Pavithrachandrasekaran27/PulseVote?utm_source=chatgpt.com)

## **Project Overview**

PulseVote provides a simple platform for creating and participating in online polls.

Users can register and log in, create polls with multiple options, browse available polls, and submit votes. Real-time notifications are delivered through WebSocket connections, with Redis Pub/Sub handling communication between the backend and connected clients.

The application follows a frontend-backend architecture, with MongoDB used to store application data.

## **Key Features**

- **User Registration:** Create an account using name, email, and password.
- **User Login:** Authenticate users using their registered credentials.
- **JWT Authentication:** Secure protected backend routes using JSON Web Tokens.
- **Poll Creation:** Authenticated users can create polls with multiple options.
- **Available Polls:** Browse polls available in the application.
- **Public Poll Access:** View individual polls through their public poll pages.
- **Voting:** Submit votes for available poll options.
- **Real-Time Notifications:** Receive notifications when polls are created or votes are submitted.
- **Responsive Interface:** Access the application through a user-friendly web interface.

## **Technology Stack**

### **Frontend**

- React.js
- Vite
- JavaScript
- HTML5
- CSS3

### **Backend**

- Go (Golang)
- Gin Web Framework
- REST API
- JWT Authentication
- WebSocket

### **Database and Real-Time Communication**

- MongoDB
- Redis Pub/Sub

### **Deployment**

\- Render

## **Application Architecture**

PulseVote follows a client-server architecture. The React frontend communicates with the Go backend through REST APIs. MongoDB stores user and poll information, while Redis Pub/Sub and WebSockets handle real-time notifications.

## **Application Workflow**

### **1. User Registration and Login**

- Users register by providing their name, email, and password.
- Passwords are hashed using bcrypt before being stored.
- During login, the submitted password is verified against the stored hash.
- A JWT token is generated after successful authentication.

### **2. Poll Creation**

- Authenticated users can create polls.
- Each poll contains a question and multiple options.
- The backend validates the poll details before storing the poll in MongoDB.
- After successful creation, a notification is published through Redis.

### **3. Poll Viewing**

- Users can browse available polls.
- Individual polls can be accessed using their poll ID.
- Poll information is retrieved from MongoDB through backend API endpoints.

### **4. Voting**

- Users select an option and submit their vote.
- The backend validates the poll ID and selected option.
- MongoDB updates the selected option's vote count.
- A vote update notification is published to the corresponding Redis channel.

### **5. Real-Time Communication**

- WebSocket connections allow clients to receive real-time notifications.
- Redis Pub/Sub distributes notifications to connected WebSocket clients.
- The application uses separate Redis channels for general poll notifications and individual poll updates.

## **Real-Time Communication**

PulseVote uses **Redis Pub/Sub and WebSockets** to support real-time notifications.

### **Redis Channels**

| Channel         | Purpose                                                              |
| --------------- | -------------------------------------------------------------------- |
| `polls`         | Publishes notifications when a new poll is created                   |
| `poll:<pollID>` | Publishes notifications when a vote is submitted for a specific poll |

### **WebSocket Events**

| Event          | Description                                |
| -------------- | ------------------------------------------ |
| `poll_created` | Indicates that a new poll has been created |
| `vote_updated` | Indicates that a vote has been submitted   |

The backend publishes events to Redis channels, and the WebSocket controller forwards those messages to connected clients.

## **Authentication and Validation**

- Passwords are hashed using bcrypt.
- JWT tokens are generated using the HS256 signing algorithm.
- JWT tokens have a 24-hour expiration period.
- Protected routes use authentication middleware.
- Poll creation requires a valid authentication token.
- Poll questions and options are validated before saving.
- Poll options must have unique, non-empty IDs and non-empty text.

## **API Endpoints**

### **Authentication**

| Method | Endpoint        | Description                   | Access |
| ------ | --------------- | ----------------------------- | ------ |
| POST   | `/api/register` | Register a new user           | Public |
| POST   | `/api/login`    | Authenticate an existing user | Public |

### **Poll Management**

| Method | Endpoint              | Description              | Access        |
| ------ | --------------------- | ------------------------ | ------------- |
| POST   | `/api/polls`          | Create a new poll        | JWT Protected |
| GET    | `/api/polls`          | Retrieve available polls | Public        |
| GET    | `/api/polls/:id`      | Retrieve a specific poll | Public        |
| POST   | `/api/polls/:id/vote` | Submit a vote            | Public        |

### **WebSocket**

| Method    | Endpoint        | Description                                         |
| --------- | --------------- | --------------------------------------------------- |
| WebSocket | `/ws/polls/:id` | Receive real-time notifications for a specific poll |
| WebSocket | `/ws/polls/all` | Receive general poll creation notifications         |

## **Database Design**

MongoDB is used to store user and poll information.

### **Users Collection**

Stores registered user information.

- User ID
- Name
- Email
- Hashed Password

### **Polls Collection**

Stores poll information and voting details.

- Poll ID
- Question
- Options
- Option ID
- Option Text
- Vote Count

Each poll contains multiple options, and each option maintains its own vote count.

## **Project Structure**

```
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
│   ├── services/
│   │
│   ├── go.mod
│   ├── go.sum
│   └── main.go
│
├── frontend/
│   ├── public/
│   │
│   ├── src/
│   │   ├── assets/
│   │   ├── pages/
│   │   │   ├── AvailablePolls.jsx
│   │   │   ├── CreatePoll.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Login.jsx
│   │   │   ├── PublicPoll.jsx
│   │   │   └── Register.jsx
│   │   │
│   │   ├── App.css
│   │   ├── App.jsx
│   │   ├── config.js
│   │   ├── index.css
│   │   └── main.jsx
│   │
│   ├── package.json
│   ├── package-lock.json
│   ├── vite.config.js
│   └── index.html
│
└── README.md
```

## **Prerequisites**

Make sure the following tools and services are available:

- Go
- Node.js and npm
- MongoDB database
- Redis server
- Git

## **Installation and Setup**

### **1. Clone the Repository**

```
git clone https://github.com/Pavithrachandrasekaran27/PulseVote.git
cd PulseVote
```

### **2. Backend Setup**

Navigate to the backend directory:

```
cd backend
```

Download the Go dependencies:

```
go mod download
```

Create a `.env` file inside the `backend` directory and configure the following environment variables:

```
PORT=8080
JWT_SECRET=your_secret_key
MONGO_URI=your_mongodb_connection_string
REDIS_URL=your_redis_connection_string
```

Replace the placeholder values with valid MongoDB and Redis connection details and a secure JWT secret.

Start the backend server:

```
go run main.go
```

The backend will run at:

`http://localhost:8080`

### **3. Frontend Setup**

Open a separate terminal and navigate to the frontend directory:

```
cd frontend
```

Install the dependencies:

```
npm install
```

Configure the backend API and WebSocket URLs in:

`src/config.js`

For local development, use the appropriate local backend URLs.

Start the frontend development server:

```
npm run dev
```

The frontend will run at:

`http://localhost:5173`

## **Environment Variables**

| Variable     | Description                     |
| ------------ | ------------------------------- |
| `PORT`       | Backend server port             |
| `JWT_SECRET` | Secret key used for JWT signing |
| `MONGO_URI`  | MongoDB connection string       |
| `REDIS_URL`  | Redis connection URL            |

**Important:** Do not commit `.env` files, database credentials, Redis credentials, or secret keys to the GitHub repository.

## **Technical Decisions**

### **Why React?**

React provides a component-based approach for building interactive user interfaces and managing application state.

### **Why Go and Gin?**

Go provides efficient backend execution, while Gin simplifies REST API development and route management.

### **Why MongoDB?**

MongoDB stores user and poll information in a flexible document-based structure.

### **Why Redis Pub/Sub?**

Redis Pub/Sub enables the backend to distribute poll-related notifications through messaging channels.

### **Why WebSockets?**

WebSockets provide persistent, two-way communication between the server and connected clients, making real-time notifications possible without repeatedly requesting updates.

### **Why JWT?**

JWT provides token-based authentication for protecting routes that require a logged-in user.

## **Error Handling**

The backend handles common application errors, including:

- Invalid registration or login details.
- Duplicate email registration.
- Missing or invalid authentication tokens.
- Invalid poll IDs.
- Missing or invalid poll options.
- Polls that cannot be found.
- Database operation failures.
- Redis publishing or subscription failures.

Appropriate HTTP status codes and error responses are returned for API requests.

## **Deployment**

The application is deployed using Render.

- **Frontend:** React application hosted on Render.
- **Backend:** Go API hosted on Render.
- **Database:** MongoDB connection configured through environment variables.
- **Real-Time Messaging:** Redis connection configured through environment variables.

Production service URLs and credentials should be configured through the deployment environment settings.

## **Build and Verification**

### **Frontend Production Build**

Run the following command inside the frontend directory:

```
npm run build
```

This generates the production-ready frontend build.

### **Backend Package Check**

Run the following command inside the backend directory:

```
go test ./...
```

This checks the Go packages. The current project does not include dedicated automated test files.

## **Future Enhancements**

- Prevent users from voting multiple times on the same poll.
- Add poll expiration dates.
- Add poll creator management options.
- Improve real-time result synchronization.
- Add automated unit and integration tests.
- Improve security and WebSocket authentication.
- Add more detailed poll analytics and visualizations.

## **Author**

**Pavithra Chandrasekaran**

- **GitHub:** [https://github.com/Pavithrachandrasekaran27](https://github.com/Pavithrachandrasekaran27?utm_source=chatgpt.com)
- **LinkedIn:** [https://www.linkedin.com/in/pavithra-chandrasekaran-9754672a7](https://www.linkedin.com/in/pavithra-chandrasekaran-9754672a7?utm_source=chatgpt.com)