import { z } from 'zod';

/**
 * The most-breached passwords. Mirrored server-side in `src/app/authGate.js` so
 * a password that passes the client meter can never be rejected by the API for
 * a different reason.
 */
const COMMON_PASSWORDS = new Set([
  'password',
  'password1',
  'password123',
  '12345678',
  '123456789',
  '1234567890',
  'qwertyui',
  'qwerty123',
  'iloveyou',
  'letmein1',
  'welcome1',
  'admin123',
  'abc12345',
  'three-tier',
]);

/** Shared zod schemas for the auth forms. Used for inline field validation. */
const email = z
  .string()
  .trim()
  .min(1, 'Email is required')
  .max(254, 'That email is too long')
  .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Enter a valid email address');

export const password = z
  .string()
  .min(8, 'Use at least 8 characters')
  .max(72, 'Passwords longer than 72 characters are not supported')
  .refine((v) => !COMMON_PASSWORDS.has(v.toLowerCase()), {
    message: 'That password is too common — choose something less guessable',
  });

export const loginSchema = z.object({
  email,
  // Sign-in never applies the strength policy — an older password must still work.
  password: z.string().min(1, 'Password is required'),
});
export type LoginValues = z.infer<typeof loginSchema>;

export const magicLinkSchema = z.object({ email });
export type MagicLinkValues = z.infer<typeof magicLinkSchema>;

export const signupSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Enter your name').max(80, 'That name is too long'),
    email,
    password,
    confirmPassword: z.string().min(1, 'Confirm your password'),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });
export type SignupValues = z.infer<typeof signupSchema>;

export const forgotSchema = z.object({ email });
export type ForgotValues = z.infer<typeof forgotSchema>;

export const resetSchema = z
  .object({ password, confirmPassword: z.string().min(1, 'Confirm your password') })
  .refine((v) => v.password === v.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });
export type ResetValues = z.infer<typeof resetSchema>;

/** The Settings → Profile form. Shares the name rule with sign-up. */
export const profileSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter your name').max(80, 'That name is too long'),
});
export type ProfileValues = z.infer<typeof profileSchema>;

/** Flatten a ZodError into a `{ field: message }` map for inline display. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join('.') || 'form';
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

// --- Connect AWS -----------------------------------------------------------

export const roleArn = z
  .string()
  .trim()
  .regex(
    /^arn:aws[a-z-]*:iam::\d{12}:role\/[A-Za-z0-9+=,.@_/-]{1,512}$/,
    'Enter a valid IAM role ARN, e.g. arn:aws:iam::123456789012:role/ThreeTierConsoleReadOnly',
  );

export const awsRegion = z
  .string()
  .trim()
  .regex(/^[a-z]{2}(-[a-z]+)+-\d$/, 'Enter a valid region, e.g. us-east-1');

export const connectSchema = z.object({ roleArn, region: awsRegion });
export type ConnectValues = z.infer<typeof connectSchema>;
