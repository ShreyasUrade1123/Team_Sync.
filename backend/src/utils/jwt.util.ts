import jwt from 'jsonwebtoken';
import { config } from '../config/app.config';

export interface JWTPayload {
  userId: string;
  email: string;
  workspaceId?: string;
}

/**
 * Generate JWT access token
 * @param payload User information to encode in token
 * @returns JWT token string
 */
export const generateAccessToken = (payload: JWTPayload): string => {
  return jwt.sign(payload, config.JWT_SECRET, {
    expiresIn: config.JWT_EXPIRES_IN || '15m',
    issuer: 'teamsync',
    audience: 'teamsync-api',
  } as any);
};

/**
 * Generate JWT refresh token
 * @param payload User information to encode in token
 * @returns JWT refresh token string
 */
export const generateRefreshToken = (payload: JWTPayload): string => {
  return jwt.sign(payload, config.JWT_REFRESH_SECRET, {
    expiresIn: config.JWT_REFRESH_EXPIRES_IN || '7d',
    issuer: 'teamsync',
    audience: 'teamsync-api',
  } as any);
};

/**
 * Verify JWT access token
 * @param token JWT token to verify
 * @returns Decoded payload if valid
 * @throws Error if token is invalid or expired
 */
export const verifyAccessToken = (token: string): JWTPayload => {
  try {
    const decoded = jwt.verify(token, config.JWT_SECRET, {
      issuer: 'teamsync',
      audience: 'teamsync-api',
    }) as JWTPayload;

    return decoded;
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      throw new Error('Access token has expired');
    }
    if (error instanceof jwt.JsonWebTokenError) {
      throw new Error('Invalid access token');
    }
    throw error;
  }
};

/**
 * Verify JWT refresh token
 * @param token JWT refresh token to verify
 * @returns Decoded payload if valid
 * @throws Error if token is invalid or expired
 */
export const verifyRefreshToken = (token: string): JWTPayload => {
  try {
    const decoded = jwt.verify(token, config.JWT_REFRESH_SECRET, {
      issuer: 'teamsync',
      audience: 'teamsync-api',
    }) as JWTPayload;

    return decoded;
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      throw new Error('Refresh token has expired');
    }
    if (error instanceof jwt.JsonWebTokenError) {
      throw new Error('Invalid refresh token');
    }
    throw error;
  }
};

/**
 * Generate both access and refresh tokens
 * @param payload User information
 * @returns Object containing both tokens
 */
export const generateTokenPair = (payload: JWTPayload) => {
  return {
    accessToken: generateAccessToken(payload),
    refreshToken: generateRefreshToken(payload),
  };
};
