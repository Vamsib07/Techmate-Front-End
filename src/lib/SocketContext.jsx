import React, { createContext, useContext, useEffect, useState, useRef } from 'react';
import { initializeSocket, disconnectSocket, getSocket } from './socket';

const SocketContext = createContext(null);

export const useSocket = () => {
  return useContext(SocketContext);
};

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const initRef = useRef(false);
  const tokenCheckInterval = useRef(null);

  useEffect(() => {
    const initSocket = () => {
      const token = localStorage.getItem('token');
      if (!token || initRef.current) return;

      initRef.current = true;
      const socketInstance = initializeSocket(token);

      if (socketInstance) {
        setSocket(socketInstance);

        socketInstance.on('connect', () => {
          console.log('✓ Socket connected successfully');
          setIsConnected(true);
        });

        socketInstance.on('disconnect', () => {
          console.log('⚠ Socket disconnected');
          setIsConnected(false);
        });

        socketInstance.on('connect_error', (error) => {
          console.error('✗ Socket connection error:', error.message);
          console.error('Error type:', error.type);
          setIsConnected(false);
          
          // If it's an authentication error, the token might be invalid
          if (error.message.includes('Authentication') || error.message.includes('Invalid token')) {
            console.warn('Authentication failed, token may be expired or invalid');
            // Optionally clear the token and redirect to login
            // localStorage.removeItem('token');
          }
        });

        socketInstance.on('reconnect', (attemptNumber) => {
          console.log(`✓ Socket reconnected after ${attemptNumber} attempts`);
          setIsConnected(true);
        });

        socketInstance.on('reconnect_attempt', () => {
          console.log('Attempting to reconnect socket...');
        });

        socketInstance.on('reconnect_failed', () => {
          console.error('✗ Socket reconnection failed');
          setIsConnected(false);
        });
      }
    };

    // Try to initialize immediately
    initSocket();

    // Check for token periodically (in case user logs in after component mounts)
    tokenCheckInterval.current = setInterval(() => {
      const token = localStorage.getItem('token');
      if (token && !socket) {
        initSocket();
      } else if (!token && socket) {
        // User logged out, disconnect socket
        disconnectSocket();
        setSocket(null);
        setIsConnected(false);
        initRef.current = false;
      }
    }, 2000);

    // Cleanup on unmount
    return () => {
      if (tokenCheckInterval.current) {
        clearInterval(tokenCheckInterval.current);
      }
      disconnectSocket();
      initRef.current = false;
    };
  }, []);

  return (
    <SocketContext.Provider value={{ socket, isConnected }}>
      {children}
    </SocketContext.Provider>
  );
};

