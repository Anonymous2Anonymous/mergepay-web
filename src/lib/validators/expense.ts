/**
 * Expense creation and split validation schemas (#714).
 * Enforces valid amounts, participant allocations, and required metadata for react-hook-form.
 */
import { z } from "zod";
import { checkStellarAmount, stellarAmountMessage } from "../validations/sanitize";

export const expenseShareSchema = z.object({
  userId: z.string().trim().min(1, "Participant ID is required"),
  amount: z.string().trim().optional(),
  percent: z.union([z.string(), z.number()]).optional(),
});

const amountSchema = z
  .string()
  .trim()
  .min(1, "Amount is required")
  .superRefine((value, ctx) => {
    const res = checkStellarAmount(value);
    if (!res.ok) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: stellarAmountMessage(res.issue),
      });
    }
  });

export const splitAllocationSchema = z.object({
  userId: z.string().trim().min(1),
  amount: z.string().optional(),
  percent: z.union([z.string(), z.number()]).optional(),
});

export const splitCalculatorSchema = z.object({
  totalAmount: z.string(),
  mode: z.enum(["equal", "custom", "percentage"]),
  allocations: z.array(splitAllocationSchema),
});

export const expenseFormSchema = z.object({
  title: z.string().trim().min(1, "Title is required"),
  description: z.string().trim().optional(),
  amount: amountSchema,
  assetCode: z.string().trim().min(1, "Asset is required"),
  assetIssuer: z.string().trim().nullable().optional(),
  splitType: z.enum(["equal", "custom", "percentage"]),
  shares: z.array(expenseShareSchema).min(1, "At least one participant is required"),
  payerUserId: z.string().trim().min(1, "Payer is required"),
  memo: z.string().trim().optional(),
  receiptUrl: z.string().trim().nullable().optional(),
});

export type ExpenseFormValues = z.infer<typeof expenseFormSchema>;

export function describeSplitImbalance(_mode: string, _imbalance: bigint | null, _assetCode: string): string | null {
  return null;
}

export {
  expenseFormSchema as expenseCreationSchema,
  expenseShareSchema,
  type ExpenseFormValues,
};
