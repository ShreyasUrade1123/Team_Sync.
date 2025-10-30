import { Request, Response } from 'express';
import { verifyRefreshToken, generateAccessToken } from '../utils/jwt.util';
import { UnauthorizedException } from '../utils/appError';
import UserModel from '../models/user.model';

/**
 * Refresh access token using refresh token
 * @route POST /api/auth/refresh-token
 */
export const refreshTokenController = async (req: Request, res: Response): Promise<void> => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token is required');
    }

    // Verify refresh token
    const decoded = verifyRefreshToken(refreshToken);

    // Fetch user to ensure they still exist and are active
    const user = await UserModel.findById(decoded.userId);

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    if (!user.isActive) {
      throw new UnauthorizedException('User account is deactivated');
    }

    // Generate new access token
    const newAccessToken = generateAccessToken({
      userId: String(user._id),
      email: user.email,
      workspaceId: user.currentWorkspace ? String(user.currentWorkspace) : undefined,
    });

    res.status(200).json({
      message: 'Token refreshed successfully',
      accessToken: newAccessToken,
    });
  } catch (error) {
    if (error instanceof UnauthorizedException) {
      res.status(401).json({ message: error.message });
      return;
    }

    if (error instanceof Error) {
      if (error.message.includes('expired')) {
        res.status(401).json({
          message: 'Refresh token has expired. Please login again.',
          code: 'REFRESH_TOKEN_EXPIRED'
        });
        return;
      }
      if (error.message.includes('invalid')) {
        res.status(401).json({
          message: 'Invalid refresh token',
          code: 'REFRESH_TOKEN_INVALID'
        });
        return;
      }
    }

    res.status(500).json({ message: 'Failed to refresh token' });
  }
};
