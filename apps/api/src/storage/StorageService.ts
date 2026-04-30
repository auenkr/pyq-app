export type SaveImageInput = {
  filename: string;
  contentType: string;
  base64: string;
};

export interface StorageService {
  saveImage(input: SaveImageInput): Promise<string>;
}
