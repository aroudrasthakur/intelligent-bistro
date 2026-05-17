import { z } from "zod";

export const RegisterBodySchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email(),
  password: z.string().min(8).max(128),
});

export const LoginBodySchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const RefreshBodySchema = z.object({
  refreshToken: z.string().min(1),
});

export const AuthResponseSchema = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
  user: z.object({
    id: z.string(),
    email: z.string(),
    name: z.string(),
    role: z.string(),
    deliveryAddress: z.string().nullable().optional(),
    deliveryInstructions: z.string().nullable().optional(),
  }),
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
export type ProfileUpdateBody = z.infer<typeof ProfileUpdateBodySchema>;

export type AuthUser = {
  id: string;
  email: string;
  name: string;
  role: string;
  deliveryAddress?: string | null;
  deliveryInstructions?: string | null;
};
