import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { resolveAiCitationParts } from "./aiCitationText";

const posts = [
  { id: "post-a", title: "دليل المقال الأول" },
  { id: "post-b", title: "دليل المقال الثاني" },
];

const resolvePost = (title: string) => posts.find((post) => post.title === title);

describe("resolveAiCitationParts", () => {
  it("numbers unique cited articles in order and reuses a repeated number", () => {
    const parts = resolveAiCitationParts(
      "أولاً [[cite: دليل المقال الأول]]، ثم [[cite: دليل المقال الثاني]]، وأعود إلى [[cite: دليل المقال الأول]].",
      resolvePost,
    );

    assert.deepEqual(
      parts.filter((part) => part.type === "citation").map((part) => part.type === "citation" ? [part.number, part.post?.id] : null),
      [[1, "post-a"], [2, "post-b"], [1, "post-a"]],
    );
  });

  it("converts legacy title citations without exposing their titles as text", () => {
    const parts = resolveAiCitationParts("راجع [مقال: دليل المقال الأول].", resolvePost);

    assert.deepEqual(parts, [
      { type: "text", value: "راجع " },
      { type: "citation", number: 1, post: posts[0] },
      { type: "text", value: "." },
    ]);
  });

  it("hides an unfinished citation marker while a response is streaming", () => {
    const parts = resolveAiCitationParts("نص ظاهر [[cite: عنوان المقال غير المكتمل", resolvePost);

    assert.deepEqual(parts, [{ type: "text", value: "نص ظاهر " }]);
  });
});