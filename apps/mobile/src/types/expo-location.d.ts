declare module "expo-location" {
  export const Accuracy: {
    Balanced: unknown;
  };

  export function requestForegroundPermissionsAsync(): Promise<{ status: string }>;

  export function getCurrentPositionAsync(options?: unknown): Promise<{
    coords: {
      latitude: number;
      longitude: number;
    };
  }>;
}
