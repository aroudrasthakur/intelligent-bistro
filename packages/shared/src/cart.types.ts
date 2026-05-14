import type { z } from "zod";

import { CartLinePayloadSchema } from "./schemas.js";

export type CartItem = z.infer<typeof CartLinePayloadSchema>;

export type ModifierInCart = CartItem["modifiers"][number];
