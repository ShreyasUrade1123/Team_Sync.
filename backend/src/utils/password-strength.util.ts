/**
 * Password Strength Validation Utility
 * Provides comprehensive password validation with configurable rules
 */

export interface PasswordStrengthConfig {
  minLength?: number;
  maxLength?: number;
  requireUppercase?: boolean;
  requireLowercase?: boolean;
  requireNumbers?: boolean;
  requireSpecialChars?: boolean;
  minUppercase?: number;
  minLowercase?: number;
  minNumbers?: number;
  minSpecialChars?: number;
  disallowCommon?: boolean;
  disallowSequential?: boolean;
}

export interface PasswordValidationResult {
  isValid: boolean;
  errors: string[];
  strength: 'weak' | 'fair' | 'good' | 'strong' | 'very-strong';
  score: number; // 0-100
}

// Common weak passwords to reject
const COMMON_PASSWORDS = [
  'password', 'password123', '123456', '12345678', 'qwerty', 'abc123',
  'monkey', '1234567', 'letmein', 'trustno1', 'dragon', 'baseball',
  'iloveyou', 'master', 'sunshine', 'ashley', 'bailey', 'passw0rd',
  'shadow', '123123', '654321', 'superman', 'qazwsx', 'michael',
];

/**
 * Validate password strength
 * @param password Password to validate
 * @param config Configuration for validation rules
 * @returns Validation result with errors and strength score
 */
export const validatePasswordStrength = (
  password: string,
  config: PasswordStrengthConfig = {}
): PasswordValidationResult => {
  const {
    minLength = 8,
    maxLength = 128,
    requireUppercase = true,
    requireLowercase = true,
    requireNumbers = true,
    requireSpecialChars = true,
    minUppercase = 1,
    minLowercase = 1,
    minNumbers = 1,
    minSpecialChars = 1,
    disallowCommon = true,
    disallowSequential = true,
  } = config;

  const errors: string[] = [];
  let score = 0;

  // Check if password exists
  if (!password || password.length === 0) {
    return {
      isValid: false,
      errors: ['Password is required'],
      strength: 'weak',
      score: 0,
    };
  }

  // Length validation
  if (password.length < minLength) {
    errors.push(`Password must be at least ${minLength} characters long`);
  } else {
    score += Math.min(20, password.length - minLength + 10);
  }

  if (password.length > maxLength) {
    errors.push(`Password must not exceed ${maxLength} characters`);
  }

  // Count character types
  const uppercaseCount = (password.match(/[A-Z]/g) || []).length;
  const lowercaseCount = (password.match(/[a-z]/g) || []).length;
  const numberCount = (password.match(/[0-9]/g) || []).length;
  const specialCharCount = (password.match(/[^A-Za-z0-9]/g) || []).length;

  // Uppercase validation
  if (requireUppercase && uppercaseCount < minUppercase) {
    errors.push(
      minUppercase === 1
        ? 'Password must contain at least one uppercase letter'
        : `Password must contain at least ${minUppercase} uppercase letters`
    );
  } else if (uppercaseCount > 0) {
    score += Math.min(20, uppercaseCount * 5);
  }

  // Lowercase validation
  if (requireLowercase && lowercaseCount < minLowercase) {
    errors.push(
      minLowercase === 1
        ? 'Password must contain at least one lowercase letter'
        : `Password must contain at least ${minLowercase} lowercase letters`
    );
  } else if (lowercaseCount > 0) {
    score += Math.min(20, lowercaseCount * 5);
  }

  // Number validation
  if (requireNumbers && numberCount < minNumbers) {
    errors.push(
      minNumbers === 1
        ? 'Password must contain at least one number'
        : `Password must contain at least ${minNumbers} numbers`
    );
  } else if (numberCount > 0) {
    score += Math.min(20, numberCount * 5);
  }

  // Special character validation
  if (requireSpecialChars && specialCharCount < minSpecialChars) {
    errors.push(
      minSpecialChars === 1
        ? 'Password must contain at least one special character (!@#$%^&*)'
        : `Password must contain at least ${minSpecialChars} special characters`
    );
  } else if (specialCharCount > 0) {
    score += Math.min(20, specialCharCount * 5);
  }

  // Check for common passwords
  if (disallowCommon && COMMON_PASSWORDS.includes(password.toLowerCase())) {
    errors.push('Password is too common. Please choose a more unique password');
    score = Math.min(score, 30);
  }

  // Check for sequential characters
  if (disallowSequential && hasSequentialCharacters(password)) {
    errors.push('Password should not contain sequential characters (e.g., 123, abc)');
    score = Math.min(score, 40);
  }

  // Bonus for variety
  const varietyScore = [
    uppercaseCount > 0,
    lowercaseCount > 0,
    numberCount > 0,
    specialCharCount > 0,
  ].filter(Boolean).length;

  score += varietyScore * 5;

  // Cap score at 100
  score = Math.min(100, score);

  // Determine strength
  let strength: PasswordValidationResult['strength'];
  if (score < 30) strength = 'weak';
  else if (score < 50) strength = 'fair';
  else if (score < 70) strength = 'good';
  else if (score < 90) strength = 'strong';
  else strength = 'very-strong';

  return {
    isValid: errors.length === 0,
    errors,
    strength,
    score,
  };
};

/**
 * Check if password contains sequential characters
 */
function hasSequentialCharacters(password: string): boolean {
  const lower = password.toLowerCase();

  // Check for sequential numbers
  for (let i = 0; i < lower.length - 2; i++) {
    const char1 = lower.charCodeAt(i);
    const char2 = lower.charCodeAt(i + 1);
    const char3 = lower.charCodeAt(i + 2);

    if (char2 === char1 + 1 && char3 === char2 + 1) {
      return true;
    }
  }

  return false;
}

/**
 * Get password strength description
 */
export const getPasswordStrengthDescription = (
  strength: PasswordValidationResult['strength']
): string => {
  const descriptions = {
    weak: 'Your password is weak and easy to guess',
    fair: 'Your password is fair but could be stronger',
    good: 'Your password is good',
    strong: 'Your password is strong',
    'very-strong': 'Your password is very strong!',
  };

  return descriptions[strength];
};

/**
 * Preset configurations for different security levels
 */
export const passwordStrengthPresets = {
  // Basic security (minimum requirements)
  basic: {
    minLength: 6,
    requireUppercase: false,
    requireLowercase: true,
    requireNumbers: false,
    requireSpecialChars: false,
    disallowCommon: true,
    disallowSequential: false,
  } as PasswordStrengthConfig,

  // Standard security (recommended for most applications)
  standard: {
    minLength: 8,
    requireUppercase: true,
    requireLowercase: true,
    requireNumbers: true,
    requireSpecialChars: false,
    disallowCommon: true,
    disallowSequential: true,
  } as PasswordStrengthConfig,

  // High security (for sensitive applications)
  high: {
    minLength: 12,
    requireUppercase: true,
    requireLowercase: true,
    requireNumbers: true,
    requireSpecialChars: true,
    minUppercase: 1,
    minLowercase: 1,
    minNumbers: 2,
    minSpecialChars: 1,
    disallowCommon: true,
    disallowSequential: true,
  } as PasswordStrengthConfig,

  // Enterprise security (maximum security)
  enterprise: {
    minLength: 16,
    requireUppercase: true,
    requireLowercase: true,
    requireNumbers: true,
    requireSpecialChars: true,
    minUppercase: 2,
    minLowercase: 2,
    minNumbers: 2,
    minSpecialChars: 2,
    disallowCommon: true,
    disallowSequential: true,
  } as PasswordStrengthConfig,
};

/**
 * Generate a strong random password
 * @param length Length of password to generate
 * @returns Generated strong password
 */
export const generateStrongPassword = (length: number = 16): string => {
  const uppercase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const lowercase = 'abcdefghijklmnopqrstuvwxyz';
  const numbers = '0123456789';
  const special = '!@#$%^&*()_+-=[]{}|;:,.<>?';

  const allChars = uppercase + lowercase + numbers + special;
  let password = '';

  // Ensure at least one of each type
  password += uppercase[Math.floor(Math.random() * uppercase.length)];
  password += lowercase[Math.floor(Math.random() * lowercase.length)];
  password += numbers[Math.floor(Math.random() * numbers.length)];
  password += special[Math.floor(Math.random() * special.length)];

  // Fill remaining length
  for (let i = password.length; i < length; i++) {
    password += allChars[Math.floor(Math.random() * allChars.length)];
  }

  // Shuffle password
  return password
    .split('')
    .sort(() => Math.random() - 0.5)
    .join('');
};
