import { z } from "zod";

export const ClarifyOptionSchema = z.object({
  itemId: z.string(),
  name: z.string(),
});

export const AddItemActionSchema = z.object({
  type: z.literal("ADD_ITEM"),
  itemId: z.string(),
  quantity: z.number().int().min(1).max(20),
  modifiers: z.array(z.string()).default([]),
});

export const RemoveItemActionSchema = z.object({
  type: z.literal("REMOVE_ITEM"),
  itemId: z.string(),
});

export const UpdateQuantityActionSchema = z.object({
  type: z.literal("UPDATE_QUANTITY"),
  itemId: z.string(),
  quantity: z.number().int().min(0).max(20),
});

export const ModifyItemActionSchema = z.object({
  type: z.literal("MODIFY_ITEM"),
  itemId: z.string(),
  modifiersToAdd: z.array(z.string()).default([]),
  modifiersToRemove: z.array(z.string()).default([]),
});

export const ClearCartActionSchema = z.object({ type: z.literal("CLEAR_CART") });
export const ShowCartActionSchema = z.object({ type: z.literal("SHOW_CART") });
export const CheckoutIntentActionSchema = z.object({
  type: z.literal("CHECKOUT_INTENT"),
});

export const ClarifyActionSchema = z.object({
  type: z.literal("CLARIFY"),
  reason: z.string(),
  options: z.array(ClarifyOptionSchema),
});

/** Saved cart snapshot for later — agent/mobile manage drafts separately from menu validation. */
export const CreateDraftCartActionSchema = z.object({
  type: z.literal("CREATE_DRAFT_CART"),
  title: z.string().max(120).optional(),
});

export const SaveActiveAsDraftActionSchema = z.object({
  type: z.literal("SAVE_ACTIVE_AS_DRAFT"),
  title: z.string().max(120).optional(),
});

export const ActivateDraftCartActionSchema = z.object({
  type: z.literal("ACTIVATE_DRAFT_CART"),
  draftId: z.string().min(1),
});

export const DeleteDraftCartActionSchema = z.object({
  type: z.literal("DELETE_DRAFT_CART"),
  draftId: z.string().min(1),
});

export const AiCartActionSchema = z.discriminatedUnion("type", [
  AddItemActionSchema,
  RemoveItemActionSchema,
  UpdateQuantityActionSchema,
  ModifyItemActionSchema,
  ClearCartActionSchema,
  ShowCartActionSchema,
  CheckoutIntentActionSchema,
  ClarifyActionSchema,
  CreateDraftCartActionSchema,
  SaveActiveAsDraftActionSchema,
  ActivateDraftCartActionSchema,
  DeleteDraftCartActionSchema,
]);

export const AiParseResponseSchema = z.object({
  message: z.string(),
  actions: z.array(AiCartActionSchema),
  needsClarification: z.boolean(),
  clarificationQuestion: z.string().nullable(),
});

export type AiParseResponseInput = z.input<typeof AiParseResponseSchema>;
export type AiParseResponseParsed = z.infer<typeof AiParseResponseSchema>;

/** Single cart line as sent on the wire (parse-order, validate, place-order). */
export const CartModifierPayloadSchema = z.object({
  id: z.string(),
  name: z.string(),
  priceDelta: z.number(),
});

export const CartItemStatusSchema = z.enum(["complete", "needs_clarification"]);

export const CartLinePayloadSchema = z.object({
  cartItemId: z.string(),
  itemId: z.string(),
  name: z.string(),
  quantity: z.number().int().min(0),
  unitPrice: z.number(),
  modifiers: z.array(CartModifierPayloadSchema).default([]),
  notes: z.string().optional(),
  // Virido-extended fields. All optional so legacy carts and existing call sites
  // remain forward-compatible.
  requiredModifiers: z.array(CartModifierPayloadSchema).optional(),
  optionalModifiers: z.array(CartModifierPayloadSchema).optional(),
  specialInstructions: z.string().optional(),
  status: CartItemStatusSchema.optional(),
  missingFields: z.array(z.string()).optional(),
  lastUpdated: z.number().optional(),
});

export type CartItemStatus = z.infer<typeof CartItemStatusSchema>;

export const CartLinesFieldSchema = z.array(CartLinePayloadSchema).default([]);

export const ParseOrderBodySchema = z.object({
  message: z.string().min(1),
  cart: CartLinesFieldSchema,
});

export const CartValidateBodySchema = z.object({
  cart: CartLinesFieldSchema,
});

export const OrdersBodySchema = z.object({
  cart: CartLinesFieldSchema,
});

export const CartValidationResponseSchema = z.object({
  valid: z.boolean(),
  errors: z.array(z.string()),
  normalizedCart: z.array(CartLinePayloadSchema),
});

export const PlaceOrderResponseSchema = z.object({
  orderId: z.string(),
  eta: z.string(),
  summary: z.object({
    itemCount: z.number(),
    subtotal: z.number(),
  }),
});

export type ParseOrderBody = z.infer<typeof ParseOrderBodySchema>;
export type CartValidationResponse = z.infer<typeof CartValidationResponseSchema>;
export type PlaceOrderResponse = z.infer<typeof PlaceOrderResponseSchema>;
