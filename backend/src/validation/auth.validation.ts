import { z } from "zod";
import { validatePasswordStrength, passwordStrengthPresets } from "../utils/password-strength.util";

export const emailSchema = z
  .string()
  .trim()
  .email("Invalid email address")
  .min(1)
  .max(255);

export const passwordSchema = z
  .string()
  .trim()
  .min(8, "Password must be at least 8 characters")
  .max(128, "Password must not exceed 128 characters")
  .refine(
    (password) => {
      const result = validatePasswordStrength(password, passwordStrengthPresets.standard);
      return result.isValid;
    },
    (password) => {
      const result = validatePasswordStrength(password, passwordStrengthPresets.standard);
      return {
        message: result.errors.join(", ") || "Password does not meet security requirements",
      };
    }
  );

export const registerSchema = z.object({
  name: z.string().trim().min(1).max(255),
  email: emailSchema,
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
});
