import { NextFunction, Request, Response } from "express";
import { asyncHandler } from "../middlewares/asyncHandler.middleware";
import { config } from "../config/app.config";
import { registerSchema } from "../validation/auth.validation";
import { HTTPSTATUS } from "../config/http.config";
import { registerUserService } from "../services/auth.service";
import passport from "passport";
import { generateTokenPair } from "../utils/jwt.util";
import UserModel from "../models/user.model";

export const googleLoginCallback = asyncHandler(
  async (req: Request, res: Response) => {
    const currentWorkspace = req.user?.currentWorkspace;

    if (!currentWorkspace) {
      return res.redirect(
        `${config.FRONTEND_GOOGLE_CALLBACK_URL}?status=failure`
      );
    }

    return res.redirect(
      `${config.FRONTEND_ORIGIN}/workspace/${currentWorkspace}`
    );
  }
);

export const registerUserController = asyncHandler(
  async (req: Request, res: Response) => {
    const body = registerSchema.parse({
      ...req.body,
    });

    const { userId, workspaceId } = await registerUserService(body);

    // Fetch the created user to get complete user data
    const user = await UserModel.findById(userId);

    if (!user) {
      return res.status(HTTPSTATUS.INTERNAL_SERVER_ERROR).json({
        message: "User created but could not be retrieved",
      });
    }

    // Generate JWT tokens
    const tokens = generateTokenPair({
      userId: String(user._id),
      email: user.email,
      workspaceId: String(workspaceId),
    });

    // Return user without password
    const userWithoutPassword = user.omitPassword();

    return res.status(HTTPSTATUS.CREATED).json({
      message: "User created successfully",
      user: userWithoutPassword,
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    });
  }
);

export const loginController = asyncHandler(
  async (req: Request, res: Response, next: NextFunction) => {
    passport.authenticate(
      "local",
      (
        err: Error | null,
        user: Express.User | false,
        info: { message: string } | undefined
      ) => {
        if (err) {
          return next(err);
        }

        if (!user) {
          return res.status(HTTPSTATUS.UNAUTHORIZED).json({
            message: info?.message || "Invalid email or password",
          });
        }

        req.logIn(user, (err) => {
          if (err) {
            return next(err);
          }

          // Generate JWT tokens
          const tokens = generateTokenPair({
            userId: user._id.toString(),
            email: user.email,
            workspaceId: user.currentWorkspace?.toString(),
          });

          return res.status(HTTPSTATUS.OK).json({
            message: "Logged in successfully",
            user,
            accessToken: tokens.accessToken,
            refreshToken: tokens.refreshToken,
          });
        });
      }
    )(req, res, next);
  }
);

export const logOutController = asyncHandler(
  async (req: Request, res: Response) => {
    req.logout((err) => {
      if (err) {
        console.error("Logout error:", err);
        return res
          .status(HTTPSTATUS.INTERNAL_SERVER_ERROR)
          .json({ error: "Failed to log out" });
      }

      req.session.destroy((destroyErr) => {
        if (destroyErr) {
          console.error("Session destroy error:", destroyErr);
          return res
            .status(HTTPSTATUS.INTERNAL_SERVER_ERROR)
            .json({ error: "Failed to destroy session" });
        }

        res.clearCookie("session");
        return res
          .status(HTTPSTATUS.OK)
          .json({ message: "Logged out successfully" });
      });
    });
  }
);
