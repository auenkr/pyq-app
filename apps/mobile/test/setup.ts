import { mock } from "bun:test";

const secureStore = new Map<string, string>();

mock.module("expo-secure-store", () => ({
  getItemAsync(key: string) {
    return Promise.resolve(secureStore.get(key) ?? null);
  },
  setItemAsync(key: string, value: string) {
    secureStore.set(key, value);
    return Promise.resolve();
  },
  deleteItemAsync(key: string) {
    secureStore.delete(key);
    return Promise.resolve();
  }
}));
