const encoder = new TextEncoder();

export function iterableToTextStream(iterable: AsyncIterable<string>) {
  return new ReadableStream({
    async start(controller) {
      for await (const chunk of iterable) {
        if (chunk) {
          controller.enqueue(encoder.encode(chunk));
        }
      }
      controller.close();
    },
    cancel() {
      /* no-op */
    }
  });
}

export async function blobToBuffer(blob: Blob): Promise<Buffer> {
  const arrayBuffer = await blob.arrayBuffer();
  return Buffer.from(arrayBuffer);
}
