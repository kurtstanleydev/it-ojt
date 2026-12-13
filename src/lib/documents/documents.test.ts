import { describe, expect, it } from "vitest";
import {
  buildDocumentStorageKey,
  MAX_DOCUMENT_BYTES,
} from "@/lib/documents/constants";
import {
  commitDocumentSchema,
  presignDocumentSchema,
} from "@/lib/validators/documents";

describe("OJT PDF documents helpers & validators", () => {
  it("builds deterministic private storage keys scoped by userId", () => {
    expect(buildDocumentStorageKey("user-123", "doc-456")).toBe(
      "docs/user-123/doc-456.pdf",
    );
  });

  it("enforces PDF MIME type and 10 MB size cap on presign", () => {
    expect(
      presignDocumentSchema.safeParse({
        fileName: "dtr-december.pdf",
        sizeBytes: 512_000,
        mimeType: "application/pdf",
      }).success,
    ).toBe(true);

    expect(
      presignDocumentSchema.safeParse({
        fileName: "image.png",
        sizeBytes: 512_000,
        mimeType: "image/png",
      }).success,
    ).toBe(false);

    expect(
      presignDocumentSchema.safeParse({
        fileName: "huge.pdf",
        sizeBytes: MAX_DOCUMENT_BYTES + 1,
        mimeType: "application/pdf",
      }).success,
    ).toBe(false);
  });

  it("validates commitDocumentSchema categories and defaults", () => {
    const res = commitDocumentSchema.parse({
      storageKey: "docs/u1/d1.pdf",
      title: "Signed Week 4 DTR",
      category: "dtr",
      fileName: "week4-dtr.pdf",
      sizeBytes: 120_000,
    });
    expect(res.category).toBe("dtr");
    expect(res.mimeType).toBe("application/pdf");
  });
});
