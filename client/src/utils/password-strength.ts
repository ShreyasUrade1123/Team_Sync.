/**
 * Password Strength Validation Utility (Frontend)
 * Matches backend validation rules exactly
 */

export interface PasswordStrengthResult {
  isValid: boolean;
  strength: 'weak' | 'fair' | 'good' | 'strong';
  score: number; // 0-100
  message: string;
  color: 'red' | 'yellow' | 'green';
}

/**
 * Validate password strength (matches backend "standard" preset)
 * Requirements:
 * - Minimum 8 characters
 * - At least 1 uppercase letter
 * - At least 1 lowercase letter
 * - At least 1 number
 * - No sequential characters (123, abc)
 * - Not a common password
 */
export const validatePasswordStrength = (password: string): PasswordStrengthResult => {
  if (!password || password.length === 0) {
    return {
      isValid: false,
      strength: 'weak',
      score: 0,
      message: 'Password is required',
      color: 'red',
    };
  }

  let score = 0;
  const errors: string[] = [];

  // Check length
  if (password.length < 8) {
    errors.push('at least 8 characters');
  } else {
    score += Math.min(25, password.length - 8 + 15);
  }

  // Count character types
  const hasUppercase = /[A-Z]/.test(password);
  const hasLowercase = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const uppercaseCount = (password.match(/[A-Z]/g) || []).length;
  const lowercaseCount = (password.match(/[a-z]/g) || []).length;
  const numberCount = (password.match(/[0-9]/g) || []).length;

  // Validate required character types
  if (!hasUppercase) {
    errors.push('one uppercase letter');
  } else {
    score += Math.min(25, uppercaseCount * 5);
  }

  if (!hasLowercase) {
    errors.push('one lowercase letter');
  } else {
    score += Math.min(25, lowercaseCount * 5);
  }

  if (!hasNumber) {
    errors.push('one number');
  } else {
    score += Math.min(25, numberCount * 5);
  }

  // Check for sequential characters
  if (hasSequentialCharacters(password)) {
    errors.push('no sequential characters');
    score = Math.min(score, 40);
  }

  // Check for common passwords
  const commonPasswords = [
    'password', 'password123', '123456', '12345678', 'qwerty', 'abc123',
  ];
  if (commonPasswords.includes(password.toLowerCase())) {
    errors.push('more unique password');
    score = Math.min(score, 30);
  }

  // Bonus for variety
  const varietyScore = [hasUppercase, hasLowercase, hasNumber].filter(Boolean).length;
  score += varietyScore * 5;

  // Cap score at 100
  score = Math.min(100, score);

  // Determine strength and message
  const isValid = errors.length === 0;
  let strength: PasswordStrengthResult['strength'];
  let message: string;
  let color: PasswordStrengthResult['color'];

  if (score < 40) {
    strength = 'weak';
    color = 'red';
    if (errors.length > 0) {
      message = `Password is weak - needs ${errors.join(', ')}`;
    } else {
      message = 'Password is weak';
    }
  } else if (score < 70) {
    strength = 'fair';
    color = 'yellow';
    if (errors.length > 0) {
      message = `Password is fair - needs ${errors.join(', ')}`;
    } else {
      message = 'Password is fair';
    }
  } else {
    strength = score < 85 ? 'good' : 'strong';
    color = 'green';
    message = 'Strong password!';
  }

  return {
    isValid,
    strength,
    score,
    message,
    color,
  };
};

/**
 * Check if password contains sequential characters
 */
function hasSequentialCharacters(password: string): boolean {
  const lower = password.toLowerCase();

  // Check for sequential numbers or letters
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
