import * as SecureStore from "expo-secure-store";

// Android Keystore / SecureStore enforces a 2048-byte limit per key.
// 1800 characters leaves headroom for multi-byte UTF-8 characters.
const CHUNK_SIZE = 1800;

function chunkCountKey(key: string): string {
  return `${key}__chunks`;
}

function chunkItemKey(key: string, index: number): string {
  return `${key}__chunk_${index}`;
}

export const SecureStoreChunkedStorage = {
  async getItem(key: string): Promise<string | null> {
    const countRaw = await SecureStore.getItemAsync(chunkCountKey(key));
    if (!countRaw) {
      return SecureStore.getItemAsync(key);
    }

    const count = Number.parseInt(countRaw, 10);
    if (!Number.isFinite(count) || count <= 0) {
      return null;
    }

    const chunks = await Promise.all(
      Array.from({ length: count }, (_, i) => SecureStore.getItemAsync(chunkItemKey(key, i)))
    );

    if (chunks.some((chunk) => chunk === null)) {
      return null;
    }

    return chunks.join("");
  },

  async setItem(key: string, value: string): Promise<void> {
    const prevCountRaw = await SecureStore.getItemAsync(chunkCountKey(key));
    const prevCount = prevCountRaw ? Number.parseInt(prevCountRaw, 10) : 0;

    if (value.length <= CHUNK_SIZE) {
      await SecureStore.setItemAsync(key, value);
      await SecureStore.deleteItemAsync(chunkCountKey(key));
      if (Number.isFinite(prevCount) && prevCount > 0) {
        await Promise.all(
          Array.from({ length: prevCount }, (_, i) =>
            SecureStore.deleteItemAsync(chunkItemKey(key, i))
          )
        );
      }
      return;
    }

    const totalChunks = Math.ceil(value.length / CHUNK_SIZE);
    const writes: Promise<void>[] = [];
    for (let i = 0; i < totalChunks; i += 1) {
      const slice = value.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE);
      writes.push(SecureStore.setItemAsync(chunkItemKey(key, i), slice));
    }

    await Promise.all(writes);
    await SecureStore.setItemAsync(chunkCountKey(key), String(totalChunks));
    await SecureStore.deleteItemAsync(key);

    if (Number.isFinite(prevCount) && prevCount > totalChunks) {
      await Promise.all(
        Array.from({ length: prevCount - totalChunks }, (_, offset) =>
          SecureStore.deleteItemAsync(chunkItemKey(key, totalChunks + offset))
        )
      );
    }
  },

  async removeItem(key: string): Promise<void> {
    const countRaw = await SecureStore.getItemAsync(chunkCountKey(key));
    const count = countRaw ? Number.parseInt(countRaw, 10) : 0;

    await Promise.all([
      SecureStore.deleteItemAsync(key),
      SecureStore.deleteItemAsync(chunkCountKey(key)),
      ...(Number.isFinite(count) && count > 0
        ? Array.from({ length: count }, (_, i) =>
            SecureStore.deleteItemAsync(chunkItemKey(key, i))
          )
        : []),
    ]);
  },
};
