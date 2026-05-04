import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system/legacy";

export type PickedPdfUpload = {
  filename: string;
  contentType: "application/pdf";
  base64: string;
};

export async function pickPdfUpload(): Promise<PickedPdfUpload | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: "application/pdf",
    copyToCacheDirectory: true,
    multiple: false
  });

  if (result.canceled) {
    return null;
  }

  const [asset] = result.assets;
  if (!asset) {
    return null;
  }

  const base64 = await FileSystem.readAsStringAsync(asset.uri, {
    encoding: FileSystem.EncodingType.Base64
  });

  return {
    filename: asset.name,
    contentType: "application/pdf",
    base64
  };
}
