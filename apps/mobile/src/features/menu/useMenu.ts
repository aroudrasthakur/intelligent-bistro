import { useQuery } from "@tanstack/react-query";
import type { MenuResponse } from "@intelligent-bistro/shared";
import { fetchJson } from "../../lib/api";

export function useMenu() {
  return useQuery({
    queryKey: ["menu"],
    queryFn: async () => {
      const raw = await fetchJson<MenuResponse>("/api/menu");
      return raw;
    },
    staleTime: 60_000,
  });
}
