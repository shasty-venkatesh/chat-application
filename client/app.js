const API_URL = 'http://localhost:3000/api';
const SOCKET_URL = 'http://localhost:3000';

let socket = null;
let currentUser = null;
let currentChat = null;
let chats = [];
let typingTimeout = null;

// Authentication Functions
async function login() {
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    const errorEl = document.getElementById('loginError');

    try {
        const response = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (response.ok) {
            localStorage.setItem('token', data.token);
            currentUser = data.user;
            initializeApp();
        } else {
            errorEl.textContent = data.error || 'Login failed';
        }
    } catch (error) {
        errorEl.textContent = 'Network error. Please try again.';
    }
}

async function register() {
    const username = document.getElementById('registerUsername').value;
    const email = document.getElementById('registerEmail').value;
    const password = document.getElementById('registerPassword').value;
    const errorEl = document.getElementById('registerError');

    try {
        const response = await fetch(`${API_URL}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, email, password })
        });

        const data = await response.json();

        if (response.ok) {
            localStorage.setItem('token', data.token);
            currentUser = data.user;
            initializeApp();
        } else {
            errorEl.textContent = data.error || data.errors?.[0]?.msg || 'Registration failed';
        }
    } catch (error) {
        errorEl.textContent = 'Network error. Please try again.';
    }
}

function logout() {
    localStorage.removeItem('token');
    if (socket) {
        socket.disconnect();
    }
    location.reload();
}

function showLogin() {
    document.getElementById('loginForm').classList.remove('hidden');
    document.getElementById('registerForm').classList.add('hidden');
}

function showRegister() {
    document.getElementById('loginForm').classList.add('hidden');
    document.getElementById('registerForm').classList.remove('hidden');
}

// Initialize Application
function initializeApp() {
    document.getElementById('authScreen').style.display = 'none';
    document.getElementById('chatInterface').style.display = 'flex';
    
    document.getElementById('username').textContent = currentUser.username;
    document.getElementById('userAvatar').textContent = currentUser.username.charAt(0).toUpperCase();
    
    initializeSocket();
    loadChats();
}

// Socket.io Functions
function initializeSocket() {
    const token = localStorage.getItem('token');
    
    socket = io(SOCKET_URL, {
        auth: { token }
    });

    socket.on('connect', () => {
        console.log('Connected to WebSocket');
    });

    socket.on('new_message', (data) => {
        handleNewMessage(data);
    });

    socket.on('message_delivered', (data) => {
        updateMessageStatus(data.messageId, 'delivered');
    });

    socket.on('message_read', (data) => {
        updateMessageStatus(data.messageId, 'read');
    });

    socket.on('user_status_changed', (data) => {
        updateUserStatus(data);
    });

    socket.on('user_typing', (data) => {
        if (currentChat && currentChat._id === data.chatId) {
            showTypingIndicator(data.username);
        }
    });

    socket.on('user_stopped_typing', (data) => {
        if (currentChat && currentChat._id === data.chatId) {
            hideTypingIndicator();
        }
    });

    socket.on('error', (data) => {
        console.error('Socket error:', data.message);
    });
}

// Chat Functions
async function loadChats() {
    const token = localStorage.getItem('token');
    
    try {
        const response = await fetch(`${API_URL}/chats`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        const data = await response.json();
        chats = data.chats;
        renderChats();
    } catch (error) {
        console.error('Failed to load chats:', error);
    }
}

function renderChats() {
    const chatListEl = document.getElementById('chatList');
    chatListEl.innerHTML = '';

    if (chats.length === 0) {
        chatListEl.innerHTML = '<div style="padding: 20px; text-align: center; color: #8696a0;">No chats yet. Search for users to start chatting!</div>';
        return;
    }

    chats.forEach(chat => {
        const chatItem = createChatItem(chat);
        chatListEl.appendChild(chatItem);
    });
}

function createChatItem(chat) {
    const div = document.createElement('div');
    div.className = 'chat-item';
    div.onclick = () => selectChat(chat);

    const otherUser = chat.participants.find(p => p._id !== currentUser.id);
    const chatName = chat.chatType === 'group' ? chat.groupName : otherUser?.username;
    const isOnline = otherUser?.isOnline;

    div.innerHTML = `
        <div class="avatar">${chatName?.charAt(0).toUpperCase() || 'C'}</div>
        <div class="chat-info">
            <div class="chat-name">${chatName || 'Unknown'}</div>
            <div class="chat-preview">${chat.lastMessage?.content || 'No messages yet'}</div>
        </div>
        ${isOnline ? '<div class="online-status"></div>' : '<div class="online-status offline-status"></div>'}
    `;

    return div;
}

async function selectChat(chat) {
    currentChat = chat;
    
    document.getElementById('emptyChat').classList.add('hidden');
    document.getElementById('activeChatArea').classList.remove('hidden');

    const otherUser = chat.participants.find(p => p._id !== currentUser.id);
    const chatName = chat.chatType === 'group' ? chat.groupName : otherUser?.username;
    
    document.getElementById('chatName').textContent = chatName || 'Unknown';
    document.getElementById('chatAvatar').textContent = chatName?.charAt(0).toUpperCase() || 'C';
    document.getElementById('chatStatus').textContent = otherUser?.isOnline ? 'online' : 'offline';

    // Mark active chat in sidebar
    document.querySelectorAll('.chat-item').forEach(item => {
        item.classList.remove('active');
    });
    event?.currentTarget?.classList.add('active');

    // Load messages
    await loadMessages(chat._id);
    
    // Mark messages as read
    markChatAsRead(chat._id);
}

async function loadMessages(chatId) {
    const token = localStorage.getItem('token');
    
    try {
        const response = await fetch(`${API_URL}/chats/${chatId}/messages`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        const data = await response.json();
        renderMessages(data.messages);
    } catch (error) {
        console.error('Failed to load messages:', error);
    }
}

function renderMessages(messages) {
    const container = document.getElementById('messagesContainer');
    container.innerHTML = '';

    messages.forEach(message => {
        const messageEl = createMessageElement(message);
        container.appendChild(messageEl);
    });

    container.scrollTop = container.scrollHeight;
}

function createMessageElement(message) {
    const div = document.createElement('div');
    div.className = `message ${message.sender._id === currentUser.id ? 'own' : ''}`;
    div.dataset.messageId = message._id;

    const isOwn = message.sender._id === currentUser.id;
    const time = new Date(message.createdAt).toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit' 
    });

    let statusIcon = '';
    if (isOwn) {
        if (message.status === 'read') statusIcon = '✓✓';
        else if (message.status === 'delivered') statusIcon = '✓✓';
        else statusIcon = '✓';
    }

    div.innerHTML = `
        <div class="message-content">
            ${!isOwn && currentChat?.chatType === 'group' ? `<div class="message-sender">${message.sender.username}</div>` : ''}
            <div class="message-text">${escapeHtml(message.content)}</div>
            <div class="message-time">
                ${time}
                ${isOwn ? `<span class="message-status">${statusIcon}</span>` : ''}
            </div>
        </div>
    `;

    return div;
}

function sendMessage() {
    const input = document.getElementById('messageInput');
    const content = input.value.trim();

    if (!content || !currentChat) return;

    socket.emit('send_message', {
        chatId: currentChat._id,
        content
    });

    input.value = '';
    socket.emit('typing_stop', { chatId: currentChat._id });
}

function handleNewMessage(data) {
    if (currentChat && currentChat._id === data.chatId) {
        const messageEl = createMessageElement(data.message);
        document.getElementById('messagesContainer').appendChild(messageEl);
        document.getElementById('messagesContainer').scrollTop = 
            document.getElementById('messagesContainer').scrollHeight;

        // Send delivery acknowledgment
        if (data.message.sender._id !== currentUser.id) {
            socket.emit('message_delivered', {
                messageId: data.message._id,
                chatId: data.chatId
            });
        }
    }

    // Update chat list
    loadChats();
}

function updateMessageStatus(messageId, status) {
    const messageEl = document.querySelector(`[data-message-id="${messageId}"]`);
    if (messageEl) {
        const statusEl = messageEl.querySelector('.message-status');
        if (statusEl) {
            statusEl.textContent = status === 'read' ? '✓✓' : '✓✓';
        }
    }
}

async function markChatAsRead(chatId) {
    const token = localStorage.getItem('token');
    
    try {
        await fetch(`${API_URL}/chats/${chatId}/read`, {
            method: 'PUT',
            headers: { 'Authorization': `Bearer ${token}` }
        });
    } catch (error) {
        console.error('Failed to mark as read:', error);
    }
}

// User Search Functions
let searchTimeout = null;

async function searchUsers() {
    const query = document.getElementById('userSearch').value.trim();
    
    if (!query) {
        document.getElementById('searchResults').classList.add('hidden');
        document.getElementById('chatList').classList.remove('hidden');
        return;
    }

    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(async () => {
        const token = localStorage.getItem('token');
        
        try {
            const response = await fetch(`${API_URL}/users/search?query=${encodeURIComponent(query)}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });

            const data = await response.json();
            renderSearchResults(data.users);
        } catch (error) {
            console.error('Search failed:', error);
        }
    }, 300);
}

function renderSearchResults(users) {
    const resultsEl = document.getElementById('searchResults');
    resultsEl.innerHTML = '';

    if (users.length === 0) {
        resultsEl.innerHTML = '<div style="padding: 20px; text-align: center; color: #8696a0;">No users found</div>';
    } else {
        users.forEach(user => {
            const userItem = document.createElement('div');
            userItem.className = 'chat-item';
            userItem.onclick = () => createPrivateChat(user._id);

            userItem.innerHTML = `
                <div class="avatar">${user.username.charAt(0).toUpperCase()}</div>
                <div class="chat-info">
                    <div class="chat-name">${user.username}</div>
                    <div class="chat-preview">${user.email}</div>
                </div>
            `;

            resultsEl.appendChild(userItem);
        });
    }

    document.getElementById('chatList').classList.add('hidden');
    resultsEl.classList.remove('hidden');
}

async function createPrivateChat(participantId) {
    const token = localStorage.getItem('token');
    
    try {
        const response = await fetch(`${API_URL}/chats/private`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ participantId })
        });

        const data = await response.json();
        
        document.getElementById('userSearch').value = '';
        document.getElementById('searchResults').classList.add('hidden');
        document.getElementById('chatList').classList.remove('hidden');
        
        await loadChats();
        selectChat(data.chat);
    } catch (error) {
        console.error('Failed to create chat:', error);
    }
}

// Typing Indicators
function handleKeyPress(event) {
    if (event.key === 'Enter') {
        sendMessage();
        return;
    }

    if (!currentChat) return;

    socket.emit('typing_start', { chatId: currentChat._id });

    clearTimeout(typingTimeout);
    typingTimeout = setTimeout(() => {
        socket.emit('typing_stop', { chatId: currentChat._id });
    }, 1000);
}

function showTypingIndicator(username) {
    const indicator = document.getElementById('typingIndicator');
    indicator.textContent = `${username} is typing...`;
    indicator.classList.remove('hidden');
}

function hideTypingIndicator() {
    document.getElementById('typingIndicator').classList.add('hidden');
}

function updateUserStatus(data) {
    // Update in chat list
    loadChats();
    
    // Update in active chat header
    if (currentChat) {
        const otherUser = currentChat.participants.find(p => p._id === data.userId);
        if (otherUser) {
            document.getElementById('chatStatus').textContent = data.isOnline ? 'online' : 'offline';
        }
    }
}

function showNewChatDialog() {
    document.getElementById('userSearch').focus();
}

// Utility Functions
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Group Chat Functions
let selectedUsers = new Set();

function showGroupChatModal() {
    document.getElementById('groupChatModal').classList.add('show');
    document.getElementById('groupName').value = '';
    document.getElementById('groupUserSearch').value = '';
    selectedUsers.clear();
    searchUsersForGroup();
}

function closeGroupChatModal() {
    document.getElementById('groupChatModal').classList.remove('show');
    selectedUsers.clear();
}

async function searchUsersForGroup() {
    const query = document.getElementById('groupUserSearch').value.trim();
    const token = localStorage.getItem('token');
    
    try {
        const response = await fetch(`${API_URL}/users/search?query=${encodeURIComponent(query || 'a')}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        const data = await response.json();
        renderGroupUserList(data.users);
    } catch (error) {
        console.error('Search failed:', error);
    }
}

function renderGroupUserList(users) {
    const listEl = document.getElementById('groupUserList');
    listEl.innerHTML = '';

    if (users.length === 0) {
        listEl.innerHTML = '<div style="padding: 20px; text-align: center; color: #8696a0;">No users found</div>';
        return;
    }

    users.forEach(user => {
        const userDiv = document.createElement('div');
        userDiv.className = 'user-checkbox';
        
        const isChecked = selectedUsers.has(user._id);
        
        userDiv.innerHTML = `
            <input type="checkbox" id="user_${user._id}" ${isChecked ? 'checked' : ''} onchange="toggleUserSelection('${user._id}')">
            <label for="user_${user._id}">
                <div class="chat-name">${user.username}</div>
                <div class="chat-preview" style="font-size: 12px;">${user.email}</div>
            </label>
        `;

        listEl.appendChild(userDiv);
    });

    updateSelectedCount();
}

function toggleUserSelection(userId) {
    if (selectedUsers.has(userId)) {
        selectedUsers.delete(userId);
    } else {
        selectedUsers.add(userId);
    }
    updateSelectedCount();
}

function updateSelectedCount() {
    const count = selectedUsers.size;
    document.getElementById('selectedCount').textContent = `${count} member${count !== 1 ? 's' : ''} selected`;
}

async function createGroupChat() {
    const groupName = document.getElementById('groupName').value.trim();
    
    if (!groupName) {
        alert('Please enter a group name');
        return;
    }

    if (selectedUsers.size < 2) {
        alert('Please select at least 2 members for the group');
        return;
    }

    const token = localStorage.getItem('token');
    
    try {
        const response = await fetch(`${API_URL}/chats/group`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                groupName,
                participantIds: Array.from(selectedUsers)
            })
        });

        const data = await response.json();
        
        if (response.ok) {
            closeGroupChatModal();
            await loadChats();
            selectChat(data.chat);
        } else {
            alert(data.error || 'Failed to create group');
        }
    } catch (error) {
        console.error('Failed to create group:', error);
        alert('Network error. Please try again.');
    }
}

// Auto-login if token exists
window.onload = () => {
    const token = localStorage.getItem('token');
    if (token) {
        fetch(`${API_URL}/users/profile/${localStorage.getItem('userId') || 'me'}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        })
        .then(response => {
            if (response.ok) {
                return response.json();
            }
            throw new Error('Token invalid');
        })
        .then(data => {
            currentUser = data.user;
            initializeApp();
        })
        .catch(() => {
            localStorage.removeItem('token');
        });
    }
};
