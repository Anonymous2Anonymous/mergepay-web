import { describe, expect, it } from "vitest";
import { expenseFormSchema, splitCalculatorSchema } from "../expense";

describe("Expense Validation and Currency Precision Rules", () => {
  it("rejects negative numbers in expense amounts", () => {
    const res = expenseFormSchema.safeParse({
      title: "Dinner",
      amount: "-50.00",
      assetCode: "XLM",
      splitType: "equal",
      shares: [{ userId: "u1" }],
      payerUserId: "u1",
    });
    expect(res.success).toBe(false);
  });

  it("rejects amounts with more than 7 decimal places (Stellar precision rule)", () => {
    const res = expenseFormSchema.safeParse({
      title: "Dinner",
      amount: "10.12345678",
      assetCode: "XLM",
      splitType: "equal",
      shares: [{ userId: "u1" }],
      payerUserId: "u1",
    });
    expect(res.success).toBe(false);
  });

  it("accepts valid amounts up to 7 decimal places", () => {
    const res = expenseFormSchema.safeParse({
      title: "Dinner",
      amount: "10.1234567",
      assetCode: "XLM",
      splitType: "equal",
      shares: [{ userId: "u1" }],
      payerUserId: "u1",
    });
    expect(res.success).toBe(true);
  });

  it("rejects empty titles and missing payers", () => {
    const res = expenseFormSchema.safeParse({
      title: "   ",
      amount: "10.00",
      assetCode: "XLM",
      splitType: "equal",
      shares: [{ userId: "u1" }],
      payerUserId: "",
    });
    expect(res.success).toBe(false);
  });

  it("validates custom split allocations correctly", () => {
    const valid = splitCalculatorSchema.safeParse({
      totalAmount: "100",
      mode: "custom",
      allocations: [
        { userId: "u1", amount: "40" },
        { userId: "u2", amount: "60" },
      ],
    });
    expect(valid.success).toBe(true);

    const invalid = splitCalculatorSchema.safeParse({
      totalAmount: "100",
      mode: "custom",
      allocations: [
        { userId: "u1", amount: "40" },
        { userId: "u2", amount: "50" },
      ],
    });
    expect(invalid.success).toBe(false);
  });
});
