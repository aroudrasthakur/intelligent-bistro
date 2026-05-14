import type { ModifierGroupDto, ModifierOptionDto } from "@intelligent-bistro/shared";
import { useMemo } from "react";
import { Pressable, Text, View } from "react-native";

export default function ModifierSelector({
  groups,
  selected,
  onChange,
}: {
  groups: ModifierGroupDto[];
  selected: Record<string, string[]>;
  onChange: (next: Record<string, string[]>) => void;
}) {
  const enabled = useMemo(() => groups.filter((g) => g.options.length > 0), [groups]);

  return (
    <View className="gap-4">
      {enabled.map((g) => {
        const values = selected[g.id] ?? [];
        const max = g.maxSelect > 0 ? g.maxSelect : 1;
        const multi = max > 1;

        return (
          <View key={g.id}>
            <Text className="text-bistro-primary font-semibold mb-2">{g.name}</Text>
            <View className="flex-row flex-wrap gap-2">
              {g.options.map((o) => {
                const on = values.includes(o.id);
                return (
                  <Pressable
                    key={o.id}
                    onPress={() => {
                      let nextVals = [...values];
                      if (multi) {
                        if (on) nextVals = nextVals.filter((x) => x !== o.id);
                        else {
                          nextVals.push(o.id);
                          if (nextVals.length > max) nextVals = nextVals.slice(-max);
                        }
                      } else {
                        nextVals = on ? [] : [o.id];
                      }
                      onChange({ ...selected, [g.id]: nextVals });
                    }}
                    className={
                      on
                        ? "px-3 py-2 rounded-full bg-bistro-primary"
                        : "px-3 py-2 rounded-full bg-bistro-card border border-bistro-line"
                    }
                  >
                    <Text className={on ? "text-bistro-bg font-semibold" : "text-bistro-primary"}>
                      {o.name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        );
      })}
    </View>
  );
}

export function selectedOptionsFromState(
  groups: ModifierGroupDto[],
  selected: Record<string, string[]>,
): ModifierOptionDto[] {
  const out: ModifierOptionDto[] = [];
  for (const g of groups) {
    const ids = selected[g.id] ?? [];
    for (const id of ids) {
      const opt = g.options.find((o) => o.id === id);
      if (opt) out.push(opt);
    }
  }
  return out;
}
