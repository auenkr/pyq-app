import { mkdir } from "node:fs/promises";
import { extname, join } from "node:path";
import { config } from "../config";
import type { SaveImageInput, StorageService } from "./StorageService";

export class LocalStorageService implements StorageService {
  async saveImage(input: SaveImageInput): Promise<string> {
    await mkdir(config.uploadDir, { recursive: true });
    const ext = extname(input.filename) || ".jpg";
    const path = join(config.uploadDir, `${crypto.randomUUID()}${ext}`);
    await Bun.write(path, Buffer.from(input.base64, "base64"));
    return path;
  }
}
