export type AddItemAction = {
  type: "ADD_ITEM";
  itemId: string;
  quantity: number;
  modifiers: string[];
};

export type RemoveItemAction = {
  type: "REMOVE_ITEM";
  itemId: string;
};

export type UpdateQuantityAction = {
  type: "UPDATE_QUANTITY";
  itemId: string;
  quantity: number;
};

export type ModifyItemAction = {
  type: "MODIFY_ITEM";
  itemId: string;
  modifiersToAdd: string[];
  modifiersToRemove: string[];
};

export type ClearCartAction = { type: "CLEAR_CART" };
export type ShowCartAction = { type: "SHOW_CART" };
export type CheckoutIntentAction = { type: "CHECKOUT_INTENT" };

export type ClarifyOption = {
  itemId: string;
  name: string;
};

export type ClarifyAction = {
  type: "CLARIFY";
  reason: string;
  options: ClarifyOption[];
};

export type AiCartAction =
  | AddItemAction
  | RemoveItemAction
  | UpdateQuantityAction
  | ModifyItemAction
  | ClearCartAction
  | ShowCartAction
  | CheckoutIntentAction
  | ClarifyAction;

export type AiParseResponse = {
  message: string;
  actions: AiCartAction[];
  needsClarification: boolean;
  clarificationQuestion: string | null;
};
