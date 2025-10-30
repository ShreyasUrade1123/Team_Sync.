import React, { createContext, useContext, useEffect, useState } from "react";
import { io, Socket } from "socket.io-client";

interface Notification {
  type: string;
  message: string;
  taskId?: string;
  projectId?: string;
  createdAt: Date;
}

interface OnlineUser {
  userId: string;
  email: string;
  name: string;
}

interface SocketContextType {
  socket: Socket | null;
  isConnected: boolean;
  notifications: Notification[];
  onlineUsers: OnlineUser[];
  joinWorkspace: (workspaceId: string) => void;
  leaveWorkspace: (workspaceId: string) => void;
  joinProject: (projectId: string) => void;
  leaveProject: (projectId: string) => void;
  viewTask: (taskId: string, projectId: string) => void;
  stopViewingTask: (taskId: string, projectId: string) => void;
  markNotificationAsRead: (index: number) => void;
  clearAllNotifications: () => void;
}

const SocketContext = createContext<SocketContextType | undefined>(undefined);

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error("useSocket must be used within a SocketProvider");
  }
  return context;
};

interface SocketProviderProps {
  children: React.ReactNode;
}

export const SocketProvider: React.FC<SocketProviderProps> = ({ children }) => {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [onlineUsers, setOnlineUsers] = useState<OnlineUser[]>([]);

  useEffect(() => {
    const SOCKET_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

    const newSocket = io(SOCKET_URL, {
      withCredentials: true,
      transports: ["websocket", "polling"],
    });

    newSocket.on("connect", () => {
      console.log("Socket connected");
      setIsConnected(true);
    });

    newSocket.on("disconnect", () => {
      console.log("Socket disconnected");
      setIsConnected(false);
    });

    newSocket.on("connect_error", (error) => {
      console.error("Socket connection error:", error);
      setIsConnected(false);
    });

    // Listen for notifications
    newSocket.on("notification:new", (notification: Notification) => {
      setNotifications((prev) => [notification, ...prev].slice(0, 50)); // Keep last 50 notifications
    });

    // Listen for user presence
    newSocket.on("user:online", (user: OnlineUser) => {
      setOnlineUsers((prev) => {
        const exists = prev.some((u) => u.userId === user.userId);
        if (exists) return prev;
        return [...prev, user];
      });
    });

    newSocket.on("user:offline", (data: { userId: string }) => {
      setOnlineUsers((prev) => prev.filter((u) => u.userId !== data.userId));
    });

    setSocket(newSocket);

    return () => {
      newSocket.close();
    };
  }, []);

  const joinWorkspace = (workspaceId: string) => {
    if (socket) {
      socket.emit("join:workspace", workspaceId);
    }
  };

  const leaveWorkspace = (workspaceId: string) => {
    if (socket) {
      socket.emit("leave:workspace", workspaceId);
    }
  };

  const joinProject = (projectId: string) => {
    if (socket) {
      socket.emit("join:project", projectId);
    }
  };

  const leaveProject = (projectId: string) => {
    if (socket) {
      socket.emit("leave:project", projectId);
    }
  };

  const viewTask = (taskId: string, projectId: string) => {
    if (socket) {
      socket.emit("task:viewing", { taskId, projectId });
    }
  };

  const stopViewingTask = (taskId: string, projectId: string) => {
    if (socket) {
      socket.emit("task:stop-viewing", { taskId, projectId });
    }
  };

  const markNotificationAsRead = (index: number) => {
    setNotifications((prev) => prev.filter((_, i) => i !== index));
  };

  const clearAllNotifications = () => {
    setNotifications([]);
  };

  const value: SocketContextType = {
    socket,
    isConnected,
    notifications,
    onlineUsers,
    joinWorkspace,
    leaveWorkspace,
    joinProject,
    leaveProject,
    viewTask,
    stopViewingTask,
    markNotificationAsRead,
    clearAllNotifications,
  };

  return (
    <SocketContext.Provider value={value}>{children}</SocketContext.Provider>
  );
};
