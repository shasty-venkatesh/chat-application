# WhatsApp Clone - Real-time Chat Application

A full-featured WhatsApp-like chat application built with WebSocket (Socket.io) and MongoDB Atlas. This application supports real-time messaging, delivery status tracking, online/offline presence, and both 1-on-1 and group chats.

## Features ✨

### User Features
- ✅ User registration & login with JWT authentication
- ✅ 1-on-1 private chat
- ✅ Group chat support
- ✅ Send & receive messages in real-time
- ✅ Message delivery status (sent, delivered, read)
- ✅ Online/offline presence tracking
- ✅ User search functionality
- ✅ Typing indicators

### Real-time Features
- ✅ Messages delivered instantly when user is online
- ✅ Offline message delivery when user comes online
- ✅ Real-time status updates
- ✅ WebSocket-based communication for low latency

### Non-functional Requirements
- ✅ Low latency chat experience
- ✅ Scalable architecture
- ✅ Message ordering preservation
- ✅ Fault tolerance with MongoDB Atlas

## Tech Stack 🛠️

### Backend
- Node.js + Express.js
- Socket.io (WebSocket)
- MongoDB Atlas (Database)
- JWT (Authentication)
- Bcrypt (Password hashing)

### Frontend
- HTML5 + CSS3
- Vanilla JavaScript
- Socket.io Client

## Project Structure 📁

```
chat/
├── models/
│   ├── User.js           # User model with authentication
│   ├── Chat.js           # Chat model (private & group)
│   └── Message.js        # Message model with delivery status
├── routes/
│   ├── auth.js           # Authentication endpoints
│   ├── users.js          # User management endpoints
│   └── chats.js          # Chat & message endpoints
├── middleware/
│   └── auth.js           # JWT authentication middleware
├── socket/
│   └── socketHandler.js  # WebSocket event handlers
├── client/
│   ├── index.html        # Frontend UI
│   └── app.js            # Frontend JavaScript
├── server.js             # Main server file
├── package.json          # Dependencies
├── .env.example          # Environment variables template
└── README.md             # This file
```

## Setup Instructions 🚀

### Prerequisites
- Node.js (v14 or higher)
- MongoDB Atlas account
- npm or yarn

### 1. Clone and Install Dependencies

```bash
cd "e:\System design\chat"
npm install
```

### 2. Set up MongoDB Atlas

1. Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Create a free account or sign in
3. Create a new cluster (free tier available)
4. Click "Connect" on your cluster
5. Choose "Connect your application"
6. Copy the connection string

### 3. Configure Environment Variables

Create a `.env` file in the root directory:

```bash
cp .env.example .env
```

Edit `.env` and add your configuration:

```env
MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/whatsapp-clone?retryWrites=true&w=majority
JWT_SECRET=your_super_secret_jwt_key_here_change_in_production
PORT=3000
CLIENT_URL=http://localhost:8080
```

**Important:** Replace `<username>` and `<password>` with your MongoDB Atlas credentials.

### 4. Start the Server

```bash
npm start
```

Or for development with auto-restart:

```bash
npm run dev
```

Server will start on `http://localhost:3000`

### 5. Open the Client

You can serve the client folder using any static server. For example:

```bash
# Using Python
cd client
python -m http.server 8080

# Or using Node.js http-server
npx http-server client -p 8080
```

Then open `http://localhost:8080` in your browser.

## API Documentation 📚

### Authentication

#### Register
```http
POST /api/auth/register
Content-Type: application/json

{
  "username": "john_doe",
  "email": "john@example.com",
  "password": "password123"
}
```

#### Login
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "password123"
}
```

### Users

#### Search Users
```http
GET /api/users/search?query=john
Authorization: Bearer <token>
```

#### Get User Profile
```http
GET /api/users/profile/:userId
Authorization: Bearer <token>
```

#### Update Profile
```http
PUT /api/users/profile
Authorization: Bearer <token>
Content-Type: application/json

{
  "username": "new_username",
  "status": "Hey there!"
}
```

### Chats

#### Create Private Chat
```http
POST /api/chats/private
Authorization: Bearer <token>
Content-Type: application/json

{
  "participantId": "user_id_here"
}
```

#### Create Group Chat
```http
POST /api/chats/group
Authorization: Bearer <token>
Content-Type: application/json

{
  "groupName": "My Group",
  "participantIds": ["user_id_1", "user_id_2"]
}
```

#### Get All Chats
```http
GET /api/chats
Authorization: Bearer <token>
```

#### Get Chat Messages
```http
GET /api/chats/:chatId/messages?limit=50&before=2024-01-01
Authorization: Bearer <token>
```

#### Mark Messages as Read
```http
PUT /api/chats/:chatId/read
Authorization: Bearer <token>
```

## WebSocket Events 🔌

### Client → Server

- `send_message` - Send a new message
  ```javascript
  socket.emit('send_message', {
    chatId: 'chat_id',
    content: 'Hello!'
  });
  ```

- `message_delivered` - Acknowledge message delivery
- `message_read` - Acknowledge message read
- `typing_start` - User started typing
- `typing_stop` - User stopped typing

### Server → Client

- `new_message` - New message received
- `message_delivered` - Message was delivered
- `message_read` - Message was read
- `user_status_changed` - User came online/offline
- `user_typing` - Someone is typing
- `user_stopped_typing` - User stopped typing

## Usage Guide 💡

### 1. Create an Account
- Open the application in your browser
- Click "Create Account"
- Fill in username, email, and password
- Click "Register"

### 2. Start Chatting
- Search for users using the search box
- Click on a user to create a private chat
- Type your message and press Enter or click Send

### 3. Message Status
- ✓ Single checkmark: Message sent
- ✓✓ Double checkmark: Message delivered
- ✓✓ Blue checkmarks: Message read

### 4. Online Status
- Green dot: User is online
- Gray dot: User is offline

## Architecture Overview 🏗️

### Message Flow
1. User sends message via WebSocket
2. Server validates and saves to MongoDB
3. Server emits message to all participants in chat room
4. Online users receive instantly via WebSocket
5. Offline users receive when they connect
6. Delivery/read receipts sent back to sender

### Database Schema

**Users Collection:**
- username, email, password (hashed)
- isOnline, lastSeen, socketId
- avatar, status

**Chats Collection:**
- chatType (private/group)
- participants array
- groupName, groupAdmin (for groups)
- lastMessage, lastMessageTime

**Messages Collection:**
- chatId, sender, content
- status (sent/delivered/read)
- deliveredTo, readBy arrays
- timestamps

## Performance Considerations ⚡

- Indexed queries on MongoDB for fast lookups
- Message pagination to limit data transfer
- WebSocket rooms for efficient broadcasting
- Connection pooling for database
- JWT for stateless authentication

## Security Features 🔒

- Password hashing with bcrypt
- JWT token authentication
- Protected API endpoints
- Input validation
- CORS configuration

## Troubleshooting 🔧

### Can't connect to MongoDB
- Verify your MongoDB Atlas connection string
- Check if your IP is whitelisted in MongoDB Atlas
- Ensure database user has proper permissions

### WebSocket connection failed
- Check if PORT 3000 is available
- Verify CLIENT_URL in .env matches your frontend URL
- Check browser console for errors

### Messages not delivering
- Ensure both users are connected
- Check server logs for errors
- Verify JWT token is valid

## Future Enhancements 🚀

- End-to-end encryption
- File/image sharing
- Voice/video calls
- Message search
- Message reactions
- User blocking
- Push notifications
- Message forwarding
- Status updates

## Contributing 🤝

Feel free to submit issues and enhancement requests!

## License 📄

This project is open source and available under the MIT License.

## Support 💬

For questions or issues, please create an issue in the repository.

---

**Happy Chatting! 💬**
#   c h a t - a p p l i c a t i o n  
 