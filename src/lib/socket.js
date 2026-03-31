import { io } from 'socket.io-client';

// Get the base API URL and construct socket URL
const getSocketUrl = () => {
  const apiUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4001/api';
  
  // Remove trailing /api if present, and any trailing slashes
  let socketUrl = apiUrl.replace(/\/api\/?$/, '').replace(/\/$/, '');
  
  // If no protocol is specified, assume http for localhost
  if (!socketUrl.startsWith('http://') && !socketUrl.startsWith('https://')) {
    socketUrl = `http://${socketUrl}`;
  }
  
  // In production, if API URL is HTTPS, socket should use the same protocol
  // Socket.io will automatically use wss:// for https:// URLs
  return socketUrl || 'http://localhost:4001';
};

const SOCKET_URL = getSocketUrl();

let socket = null;
let isInitializing = false;

export const initializeSocket = (token) => {
  // If socket already exists and is connected, return it
  if (socket && socket.connected) {
    return socket;
  }

  // If socket exists but disconnected, try to reconnect instead of creating new
  if (socket && !socket.connected) {
    socket.connect();
    return socket;
  }

  // Prevent multiple simultaneous initializations
  if (isInitializing) {
    return null;
  }

  isInitializing = true;

  const authToken = token || localStorage.getItem('token');
  
  if (!authToken) {
    console.warn('No token available for socket connection');
    isInitializing = false;
    return null;
  }

  try {
    console.log(`Attempting to connect to socket at: ${SOCKET_URL}`);
    
    socket = io(SOCKET_URL, {
      auth: {
        token: authToken,
      },
      // Try websocket first, fallback to polling if needed (important for production)
      transports: ['websocket', 'polling'],
      // Reconnection settings
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 10, // Increased for production
      reconnectionDelayMax: 5000,
      timeout: 20000,
      // Force new connection to avoid stale connections
      forceNew: false,
      // Upgrade timeout for production
      upgrade: true,
      // Remember transport preference
      rememberUpgrade: true,
    });

    socket.on('connect', () => {
      console.log('✓ Socket connected:', socket.id, 'Transport:', socket.io.engine.transport.name);
      isInitializing = false;
    });

    socket.on('connect_error', (error) => {
      console.error('✗ Socket connection error:', error.message);
      console.error('Error details:', {
        type: error.type,
        description: error.description,
        context: error.context
      });
      isInitializing = false;
      
      // If websocket fails, it will automatically try polling
      // Log this for debugging
      if (error.message.includes('websocket')) {
        console.log('WebSocket failed, will try polling...');
      }
    });

    socket.on('disconnect', (reason) => {
      console.log('⚠ Socket disconnected:', reason);
      isInitializing = false;
      
      // If disconnect is due to server closing, don't try to reconnect immediately
      if (reason === 'io server disconnect') {
        socket.connect();
      }
    });

    socket.on('reconnect', (attemptNumber) => {
      console.log(`✓ Socket reconnected after ${attemptNumber} attempts`);
    });

    socket.on('reconnect_attempt', (attemptNumber) => {
      console.log(`Attempting to reconnect (${attemptNumber})...`);
    });

    socket.on('reconnect_error', (error) => {
      console.error('Reconnection error:', error.message);
    });

    socket.on('reconnect_failed', () => {
      console.error('✗ Socket reconnection failed after all attempts');
    });

    return socket;
  } catch (error) {
    console.error('Failed to initialize socket:', error);
    isInitializing = false;
    return null;
  }
};

export const getSocket = () => {
  // Simply return existing socket if available
  if (socket) {
    return socket;
  }
  
  // Only initialize if we have a token and not already initializing
  const token = localStorage.getItem('token');
  if (token && !isInitializing) {
    return initializeSocket(token);
  }
  
  return null;
};

export const disconnectSocket = () => {
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
    isInitializing = false;
  }
};

export const sendMessage = (data) => {
  if (socket && socket.connected) {
    socket.emit('send_message', data);
  } else {
    console.error('Socket not connected');
  }
};

export const markAsRead = (senderId) => {
  if (socket && socket.connected) {
    socket.emit('mark_as_read', { sender_id: senderId });
  }
};

export const startTyping = (receiverId) => {
  if (socket && socket.connected) {
    socket.emit('typing_start', { receiver_id: receiverId });
  }
};

export const stopTyping = (receiverId) => {
  if (socket && socket.connected) {
    socket.emit('typing_stop', { receiver_id: receiverId });
  }
};

export default {
  initializeSocket,
  getSocket,
  disconnectSocket,
  sendMessage,
  markAsRead,
  startTyping,
  stopTyping,
};

