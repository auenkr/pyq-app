import { describe, expect, test } from "bun:test";
import { createTrpcClient, trpc } from "./index";

describe("api client", () => {
  test("exports trpc helpers", () => {
    expect(trpc).toBeDefined();
    expect(createTrpcClient("http://localhost:4000/trpc", () => undefined)).toBeDefined();
  });
});
