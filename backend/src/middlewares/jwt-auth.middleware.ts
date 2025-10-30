import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken } from '../utils/jwt.util';
import { UnauthorizedException } from '../utils/appError';
import UserModel from '../models/user.model';

/**
 * Middleware to authenticate requests using JWT token
 * Supports both Bearer token (Authorization header) and cookie-based auth
 */
export const jwtAuthMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    let token: string | undefined;

    // Check Authorization header for Bearer token
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7);
    }

    // Fallback to cookie if no Bearer token
    if (!token && req.cookies?.accessToken) {
      token = req.cookies.accessToken;
    }

    // If no token found, throw unauthorized error
    if (!token) {
      throw new UnauthorizedException('No authentication token provided');
    }

    // Verify token
    const decoded = verifyAccessToken(token);

    // Fetch user from database
    const user = await UserModel.findById(decoded.userId);

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    if (!user.isActive) {
      throw new UnauthorizedException('User account is deactivated');
    }

    // Attach user to request object
    req.user = {
      _id: user._id,
      email: user.email,
      name: user.name,
      currentWorkspace: user.currentWorkspace,
    };

    next();
  } catch (error) {
    if (error instanceof UnauthorizedException) {
      return res.status(401).json({ message: error.message });
    }

    // Handle JWT-specific errors
    if (error instanceof Error) {
      if (error.message.includes('expired')) {
        return res.status(401).json({ message: 'Token has expired', code: 'TOKEN_EXPIRED' });
      }
      if (error.message.includes('invalid')) {
        return res.status(401).json({ message: 'Invalid token', code: 'TOKEN_INVALID' });
      }
    }

    return res.status(401).json({ message: 'Authentication failed' });
  }
};

/**
 * Optional JWT auth middleware - doesn't fail if no token provided
 * Useful for routes that work with or without authentication
 */
export const optionalJwtAuthMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    let token: string | undefined;

    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7);
    }

    if (!token && req.cookies?.accessToken) {
      token = req.cookies.accessToken;
    }

    // If no token, just continue without setting req.user
    if (!token) {
      return next();
    }

    const decoded = verifyAccessToken(token);
    const user = await UserModel.findById(decoded.userId);

    if (user && user.isActive) {
      req.user = {
        _id: user._id,
        email: user.email,
        name: user.name,
        currentWorkspace: user.currentWorkspace,
      };
    }

    next();
  } catch (error) {
    // Silently fail for optional auth
    next();
  }
};
