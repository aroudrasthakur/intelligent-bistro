import { z } from "zod";

import {
  AiCartActionSchema,
  CartLinePayloadSchema,
  CartLinesFieldSchema,
} from "./schemas.js";

/** Single conversational turn forwarded by the mobile client. */
export const ViridoConversationTurnSchema = z.object({
  role: z.enum(["user", "assistant"]),
  text: z.string(),
});

/** Selected cart-item context: the line the user has currently focused. */
export const ViridoSelectedItemSchema = z.object({
  cartItemId: z.string(),
  itemId: z.string(),
  name: z.string(),
});

/** Tells the mobile client whether to update its selected-item state. */
export const ViridoSelectedItemUpdateSchema = z.object({
  cartItemId: z.string().nullable(),
  action: z.enum(["select", "clear", "keep"]),
});

/** A required-modifier (or other field) the agent still needs answered. */
export const ViridoPendingClarificationSchema = z.object({
  cartItemId: z.string().nullable(),
  field: z.string().nullable(),
  question: z.string().nullable(),
  options: z.array(z.string()).default([]),
});

/** Draft carts synced from the client so Virido can reference real draftIds safely. */
export const ViridoDraftCartWireSchema = z.object({
  id: z.string(),
  title: z.string(),
  items: CartLinesFieldSchema,
});

/** Delivery profile snapshot from the signed-in device (may be stale until refreshed). */
export const ViridoClientProfileSchema = z.object({
  deliveryAddress: z.string().nullable().optional(),
  deliveryInstructions: z.string().nullable().optional(),
});

export const ViridoIntentCategorySchema = z.enum([
  "cart_operations",
  "menu_information",
  "order_timing",
  "delivery_profile",
  "general_conversation",
]);

/** Optional structured patch suggested by the model; applied server-side when authenticated. */
export const ViridoProfileUpdateSchema = z.object({
  deliveryAddress: z.string().max(600).nullable().optional(),
  deliveryInstructions: z.string().max(600).nullable().optional(),
});

/** Request body for POST /api/virido/message. */
export const ViridoRequestSchema = z.object({
  chatId: z.string().min(1).default("default"),
  /** Short summary of this chat thread for model grounding (titles, linked drafts). */
  chatSummary: z.string().max(800).optional(),
  /** Draft cart IDs this conversation has touched (client-maintained). */
  linkedDraftCartIds: z.array(z.string()).default([]),
  clientProfile: ViridoClientProfileSchema.default({}),
  userMessage: z.string().min(1),
  currentCart: CartLinesFieldSchema,
  draftCarts: z.array(ViridoDraftCartWireSchema).default([]),
  selectedCartItem: ViridoSelectedItemSchema.nullable().default(null),
  pendingClarification: ViridoPendingClarificationSchema.nullable().default(null),
  conversationHistory: z.array(ViridoConversationTurnSchema).default([]),
});

/** Raw model JSON before profile stripping (includes profileUpdate). */
export const ViridoLlmResponseSchema = z.object({
  message: z.string(),
  cartActions: z.array(AiCartActionSchema).default([]),
  selectedItemUpdate: ViridoSelectedItemUpdateSchema,
  pendingClarification: ViridoPendingClarificationSchema.nullable(),
  isOrderComplete: z.boolean(),
  checkoutReady: z.boolean(),
  nextQuestion: z.string().nullable(),
  confidence: z.number().min(0).max(1),
  intentCategory: ViridoIntentCategorySchema.default("general_conversation"),
  estimatedOrderPrepMinutes: z.number().int().min(0).max(400).nullable().optional(),
  profileUpdate: ViridoProfileUpdateSchema.nullable().optional(),
});

/** Wire response returned to clients after validation and server-side enrichment. */
export const ViridoResponseSchema = z.object({
  message: z.string(),
  cartActions: z.array(AiCartActionSchema).default([]),
  selectedItemUpdate: ViridoSelectedItemUpdateSchema,
  pendingClarification: ViridoPendingClarificationSchema.nullable(),
  isOrderComplete: z.boolean(),
  checkoutReady: z.boolean(),
  nextQuestion: z.string().nullable(),
  confidence: z.number().min(0).max(1),
  intentCategory: ViridoIntentCategorySchema,
  estimatedOrderPrepMinutes: z.number().int().min(0).max(400).nullable(),
  kitchenPrepMinutes: z.number().int().min(0).max(400).nullable(),
  deliveryBufferMinutes: z.number().int().min(0).max(120).nullable(),
  profileApplied: z.boolean(),
  needsDeliveryProfile: z.boolean(),
  deliverySnapshot: z
    .object({
      deliveryAddress: z.string().nullable(),
      deliveryInstructions: z.string().nullable(),
    })
    .optional(),
});

export type ViridoIntentCategory = z.infer<typeof ViridoIntentCategorySchema>;
export type ViridoConversationTurn = z.infer<typeof ViridoConversationTurnSchema>;
export type ViridoSelectedItem = z.infer<typeof ViridoSelectedItemSchema>;
export type ViridoSelectedItemUpdate = z.infer<typeof ViridoSelectedItemUpdateSchema>;
export type ViridoPendingClarification = z.infer<typeof ViridoPendingClarificationSchema>;
export type ViridoDraftCartWire = z.infer<typeof ViridoDraftCartWireSchema>;
export type ViridoClientProfile = z.infer<typeof ViridoClientProfileSchema>;
export type ViridoProfileUpdate = z.infer<typeof ViridoProfileUpdateSchema>;
export type ViridoRequest = z.infer<typeof ViridoRequestSchema>;
export type ViridoLlmResponse = z.infer<typeof ViridoLlmResponseSchema>;
export type ViridoResponse = z.infer<typeof ViridoResponseSchema>;

/** Convenience type-guard the API and mobile both use. */
export type ViridoCartLine = z.infer<typeof CartLinePayloadSchema>;
