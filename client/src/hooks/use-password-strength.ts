import { useState, useEffect } from 'react';
import { validatePasswordStrength, PasswordStrengthResult } from '@/utils/password-strength';

/**
 * Hook for real-time password strength validation
 * Debounces validation to avoid excessive computation
 */
export const usePasswordStrength = (password: string, debounceMs: number = 300) => {
  const [result, setResult] = useState<PasswordStrengthResult>({
    isValid: false,
    strength: 'weak',
    score: 0,
    message: '',
    color: 'red',
  });

  useEffect(() => {
    // Don't validate empty password (avoid showing error on page load)
    if (password.length === 0) {
      setResult({
        isValid: false,
        strength: 'weak',
        score: 0,
        message: '',
        color: 'red',
      });
      return;
    }

    // Debounce validation
    const timer = setTimeout(() => {
      const validationResult = validatePasswordStrength(password);
      setResult(validationResult);
    }, debounceMs);

    return () => clearTimeout(timer);
  }, [password, debounceMs]);

  return result;
};
