import { describe, expect, it } from "vitest";
import { namaSapaan } from "./sapaan";

describe("namaSapaan", () => {
  it("memakai kata pertama nama", () => {
    expect(namaSapaan("Vincent Santoso")).toBe("Vincent");
    expect(namaSapaan("Dimas")).toBe("Dimas");
  });
  it("panggilan ikut dengan nama sesudahnya", () => {
    expect(namaSapaan("Bu Sri")).toBe("Bu Sri");
    expect(namaSapaan("Pak Hendra Wijaya")).toBe("Pak Hendra");
    expect(namaSapaan("bu. Lastri")).toBe("bu. Lastri");
  });
  it("panggilan saja atau kosong", () => {
    expect(namaSapaan("Bu")).toBe("Bu");
    expect(namaSapaan("  ")).toBe("");
  });
});
