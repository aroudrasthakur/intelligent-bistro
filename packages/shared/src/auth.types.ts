import { z } from "zod";

export const AuthProviderSchema = z.enum(["google", "apple"]);
export const AuthChannelSchema = z.enum(["email", "phone"]);
export const AuthOtpPurposeSchema = z.enum([
  "signup",
  "login",
  "password_reset",
  "contact_verification",
]);

export const ContactIdentifierSchema = z.string().trim().min(3).max(254);

export const AuthPasswordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128, "Password must be 128 characters or fewer")
  .regex(/[a-z]/, "Password must include a lowercase letter")
  .regex(/[A-Z]/, "Password must include an uppercase letter")
  .regex(/[0-9]/, "Password must include a number");

const EmailOrPhoneBodySchema = z
  .object({
    email: z.string().trim().email().optional(),
    phone: z.string().trim().min(7).max(32).optional(),
    identifier: ContactIdentifierSchema.optional(),
  })
  .refine((v) => Boolean(v.identifier ?? v.email ?? v.phone), {
    message: "Provide an email address or phone number",
  });

export const RegisterBodySchema = z.object({
  name: z.string().min(2).max(80),
  password: AuthPasswordSchema,
}).and(EmailOrPhoneBodySchema);

export const LoginBodySchema = z.object({
  email: z.string().trim().email().optional(),
  phone: z.string().trim().min(7).max(32).optional(),
  identifier: ContactIdentifierSchema.optional(),
  password: z.string().min(1),
}).refine((v) => Boolean(v.identifier ?? v.email ?? v.phone), {
  message: "Provide an email address or phone number",
});

export const RefreshBodySchema = z.object({
  refreshToken: z.string().min(1),
});

export const AuthResponseSchema = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
  user: z.object({
    id: z.string(),
    email: z.string().nullable(),
    phone: z.string().nullable().optional(),
    name: z.string(),
    role: z.string(),
    emailVerifiedAt: z.string().nullable().optional(),
    phoneVerifiedAt: z.string().nullable().optional(),
    deliveryAddress: z.string().nullable().optional(),
    deliveryInstructions: z.string().nullable().optional(),
  }),
});

export const AuthChallengeSchema = z.object({
  challengeId: z.string(),
  purpose: AuthOtpPurposeSchema,
  channel: AuthChannelSchema,
  destinationMasked: z.string(),
  expiresAt: z.string(),
});

export const OtpRequiredResponseSchema = z.object({
  requiresOtp: z.literal(true),
  challenge: AuthChallengeSchema,
});

export const AuthFlowResponseSchema = z.union([AuthResponseSchema, OtpRequiredResponseSchema]);

export const StartOtpBodySchema = z.object({
  identifier: ContactIdentifierSchema,
  purpose: z.enum(["login", "contact_verification"]).default("login"),
});

export const VerifyOtpBodySchema = z.object({
  challengeId: z.string().min(1),
  code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code"),
});

export const PasswordResetStartBodySchema = z.object({
  identifier: ContactIdentifierSchema,
});

export const PasswordResetCompleteBodySchema = VerifyOtpBodySchema.extend({
  newPassword: AuthPasswordSchema,
});

export const ProviderAuthBodySchema = z.object({
  provider: AuthProviderSchema,
  idToken: z.string().min(20),
  nonce: z.string().min(8).max(256).optional(),
  name: z.string().trim().min(1).max(80).optional(),
});

export const OAuthExchangeBodySchema = z.object({
  code: z.string().min(16),
});

export const ProfileUpdateBodySchema = z.object({
  deliveryAddress: z.string().max(600).nullable().optional(),
  deliveryInstructions: z.string().max(600).nullable().optional(),
}).refine((p) => p.deliveryAddress !== undefined || p.deliveryInstructions !== undefined, {
  message: "Provide at least one field",
});

export type RegisterBody = z.infer<typeof RegisterBodySchema>;
export type LoginBody = z.infer<typeof LoginBodySchema>;
export type RefreshBody = z.infer<typeof RefreshBodySchema>;
export type AuthResponse = z.infer<typeof AuthResponseSchema>;
export type AuthProvider = z.infer<typeof AuthProviderSchema>;
export type AuthChannel = z.infer<typeof AuthChannelSchema>;
export type AuthOtpPurpose = z.infer<typeof AuthOtpPurposeSchema>;
export type AuthChallenge = z.infer<typeof AuthChallengeSchema>;
export type OtpRequiredResponse = z.infer<typeof OtpRequiredResponseSchema>;
export type AuthFlowResponse = z.infer<typeof AuthFlowResponseSchema>;
export type StartOtpBody = z.infer<typeof StartOtpBodySchema>;
export type VerifyOtpBody = z.infer<typeof VerifyOtpBodySchema>;
export type PasswordResetStartBody = z.infer<typeof PasswordResetStartBodySchema>;
export type PasswordResetCompleteBody = z.infer<typeof PasswordResetCompleteBodySchema>;
export type ProviderAuthBody = z.infer<typeof ProviderAuthBodySchema>;
export type OAuthExchangeBody = z.infer<typeof OAuthExchangeBodySchema>;
export type ProfileUpdateBody = z.infer<typeof ProfileUpdateBodySchema>;

export type AuthUser = {
  id: string;
  email: string | null;
  phone?: string | null;
  name: string;
  role: string;
  emailVerifiedAt?: string | null;
  phoneVerifiedAt?: string | null;
  deliveryAddress?: string | null;
  deliveryInstructions?: string | null;
};
