import { useMutation } from "@tanstack/react-query";
import type { AiParseResponse, CartItem } from "@intelligent-bistro/shared";
import { fetchJson } from "../../lib/api";

export function useParseOrder() {
  return useMutation({
    mutationFn: async (payload: { message: string; cart: CartItem[] }) => {
      return fetchJson<AiParseResponse>("/api/ai/parse-order", {
        method: "POST",
        body: JSON.stringify(payload),
      });
    },
  });
}
