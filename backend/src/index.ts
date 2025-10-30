import "dotenv/config";
import express, { NextFunction, Request, Response, RequestHandler } from "express";
import http from "http";
import cors from "cors";
import session from "express-session";
import MongoStore from "connect-mongo";
import { config } from "./config/app.config";
import connectDatabase from "./config/database.config";
import { errorHandler } from "./middlewares/errorHandler.middleware";
import { HTTPSTATUS } from "./config/http.config";
import { asyncHandler } from "./middlewares/asyncHandler.middleware";
import { BadRequestException } from "./utils/appError";
import { ErrorCodeEnum } from "./enums/error-code.enum";
import { initializeSocket } from "./config/socket.config";
import { setupSwagger } from "./config/swagger.config";

import "./config/passport.config";
import passport from "passport";
import authRoutes from "./routes/auth.route";
import userRoutes from "./routes/user.route";
import isAuthenticated from "./middlewares/isAuthenticated.middleware";
import workspaceRoutes from "./routes/workspace.route";
import memberRoutes from "./routes/member.route";
import projectRoutes from "./routes/project.route";
import taskRoutes from "./routes/task.route";
import { csrfProtection, getCsrfTokenController } from "./middlewares/security.middleware";

const app = express();
const BASE_PATH = config.BASE_PATH;

app.use(express.json());

app.use(express.urlencoded({ extended: true }));

app.use(
  session({
    secret: config.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({
      mongoUrl: config.MONGO_URI,
      touchAfter: 24 * 3600, // Lazy session update - update session only once in 24 hours
      crypto: {
        secret: config.SESSION_SECRET,
      },
    }),
    cookie: {
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
      httpOnly: true,
      secure: config.NODE_ENV === "production",
      sameSite: "lax",
    },
    name: "session",
  })
);

app.use(passport.initialize());
app.use(passport.session());

app.use(
  cors({
    origin: config.FRONTEND_ORIGIN,
    credentials: true,
  })
);

// Setup Swagger API Documentation
setupSwagger(app);

// Health check endpoint
app.get("/", (req: Request, res: Response) => {
  res.status(HTTPSTATUS.OK).json({
    message: "TeamSync API is running",
    version: "1.0.0",
    status: "healthy",
  });
});

// CSRF token endpoint (must be before CSRF protection)
app.get(`${BASE_PATH}/csrf-token`, getCsrfTokenController);

// Apply auth routes BEFORE CSRF protection (JWT auth doesn't need CSRF)
app.use(`${BASE_PATH}/auth`, authRoutes);

// Apply CSRF protection to authenticated routes only
// TEMPORARILY DISABLED: Frontend is using session cookies without CSRF tokens
// TODO: Either implement CSRF tokens in frontend OR switch to JWT Bearer authentication
// app.use(csrfProtection as RequestHandler);

app.use(`${BASE_PATH}/user`, isAuthenticated, userRoutes);
app.use(`${BASE_PATH}/workspace`, isAuthenticated, workspaceRoutes);
app.use(`${BASE_PATH}/member`, isAuthenticated, memberRoutes);
app.use(`${BASE_PATH}/project`, isAuthenticated, projectRoutes);
app.use(`${BASE_PATH}/task`, isAuthenticated, taskRoutes);

app.use(errorHandler);

// Create HTTP server and initialize Socket.io
const httpServer = http.createServer(app);
initializeSocket(httpServer);

httpServer.listen(config.PORT, async () => {
  console.log(`Server listening on port ${config.PORT} in ${config.NODE_ENV}`);
  await connectDatabase();
});
