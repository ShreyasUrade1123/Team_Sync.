import { Server as HttpServer } from "http";
import { Server, Socket } from "socket.io";
import { config } from "./app.config";
import session from "express-session";
import MongoStore from "connect-mongo";
import passport from "passport";

export interface AuthenticatedSocket extends Socket {
  user?: any;
  workspaceId?: string;
}

export let io: Server;

export const initializeSocket = (httpServer: HttpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: config.FRONTEND_ORIGIN,
      credentials: true,
    },
  });

  // Session middleware for Socket.io
  const sessionMiddleware = session({
    secret: config.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({
      mongoUrl: config.MONGO_URI,
      touchAfter: 24 * 3600,
      crypto: {
        secret: config.SESSION_SECRET,
      },
    }),
    cookie: {
      maxAge: 24 * 60 * 60 * 1000,
      httpOnly: true,
      secure: config.NODE_ENV === "production",
      sameSite: "lax",
    },
    name: "session",
  });

  // Convert Express middleware to Socket.io middleware
  io.use((socket: any, next) => {
    sessionMiddleware(socket.request as any, {} as any, next as any);
  });

  // Passport authentication middleware
  io.use((socket: any, next) => {
    passport.initialize()(socket.request as any, {} as any, () => {
      passport.session()(socket.request as any, {} as any, () => {
        if (socket.request.user) {
          socket.user = socket.request.user;
          next();
        } else {
          next(new Error("Unauthorized"));
        }
      });
    });
  });

  // Connection handler
  io.on("connection", (socket: AuthenticatedSocket) => {
    console.log(`User connected: ${socket.user?.email || "Unknown"}`);

    // Join user to their personal room
    if (socket.user?._id) {
      socket.join(`user:${socket.user._id}`);
    }

    // Join workspace room
    socket.on("join:workspace", (workspaceId: string) => {
      socket.workspaceId = workspaceId;
      socket.join(`workspace:${workspaceId}`);
      console.log(`User ${socket.user?.email} joined workspace: ${workspaceId}`);

      // Emit user presence
      io.to(`workspace:${workspaceId}`).emit("user:online", {
        userId: socket.user._id,
        email: socket.user.email,
        name: socket.user.name,
      });
    });

    // Leave workspace room
    socket.on("leave:workspace", (workspaceId: string) => {
      socket.leave(`workspace:${workspaceId}`);
      console.log(`User ${socket.user?.email} left workspace: ${workspaceId}`);

      // Emit user presence
      io.to(`workspace:${workspaceId}`).emit("user:offline", {
        userId: socket.user._id,
      });
    });

    // Join project room
    socket.on("join:project", (projectId: string) => {
      socket.join(`project:${projectId}`);
      console.log(`User ${socket.user?.email} joined project: ${projectId}`);
    });

    // Leave project room
    socket.on("leave:project", (projectId: string) => {
      socket.leave(`project:${projectId}`);
      console.log(`User ${socket.user?.email} left project: ${projectId}`);
    });

    // Task viewing indicator
    socket.on("task:viewing", (data: { taskId: string; projectId: string }) => {
      socket.join(`task:${data.taskId}`);
      io.to(`project:${data.projectId}`).emit("task:user-viewing", {
        taskId: data.taskId,
        user: {
          _id: socket.user._id,
          email: socket.user.email,
          name: socket.user.name,
        },
      });
    });

    // Stop viewing task
    socket.on("task:stop-viewing", (data: { taskId: string; projectId: string }) => {
      socket.leave(`task:${data.taskId}`);
      io.to(`project:${data.projectId}`).emit("task:user-stopped-viewing", {
        taskId: data.taskId,
        userId: socket.user._id,
      });
    });

    // Typing indicator
    socket.on("task:typing", (data: { taskId: string; projectId: string }) => {
      socket.to(`project:${data.projectId}`).emit("task:user-typing", {
        taskId: data.taskId,
        user: {
          _id: socket.user._id,
          email: socket.user.email,
          name: socket.user.name,
        },
      });
    });

    // Disconnect handler
    socket.on("disconnect", () => {
      console.log(`User disconnected: ${socket.user?.email || "Unknown"}`);

      // Notify workspace about user going offline
      if (socket.workspaceId) {
        io.to(`workspace:${socket.workspaceId}`).emit("user:offline", {
          userId: socket.user._id,
        });
      }
    });
  });

  console.log("Socket.io initialized successfully");
  return io;
};

// Helper functions to emit events
export const emitTaskUpdate = (projectId: string, workspaceId: string, task: any) => {
  if (io) {
    io.to(`project:${projectId}`).emit("task:updated", task);
    io.to(`workspace:${workspaceId}`).emit("task:updated", task);
  }
};

export const emitTaskCreate = (projectId: string, workspaceId: string, task: any) => {
  if (io) {
    io.to(`project:${projectId}`).emit("task:created", task);
    io.to(`workspace:${workspaceId}`).emit("task:created", task);
  }
};

export const emitTaskDelete = (projectId: string, workspaceId: string, taskId: string) => {
  if (io) {
    io.to(`project:${projectId}`).emit("task:deleted", { taskId });
    io.to(`workspace:${workspaceId}`).emit("task:deleted", { taskId });
  }
};

export const emitNotification = (userId: string, notification: any) => {
  if (io) {
    io.to(`user:${userId}`).emit("notification:new", notification);
  }
};

export const emitProjectUpdate = (workspaceId: string, project: any) => {
  if (io) {
    io.to(`workspace:${workspaceId}`).emit("project:updated", project);
  }
};
