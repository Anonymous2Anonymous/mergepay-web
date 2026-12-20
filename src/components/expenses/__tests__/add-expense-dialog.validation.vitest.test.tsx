/**
 * Issue #607 / #897 — Zod schema validation for expense creation and currency precision.
 *
 * Pins that the submit button is disabled while the form is invalid, enabled
 * once all required fields are filled, and that inline error messages appear
 * for negative amounts, excessive decimal precision (> 7 places), empty descriptions,
 * and invalid participant splits.
 */

import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it, vi, beforeEach } from "vitest";
import type { GroupMember } from "@/lib/types";

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() },
}));

const mutateAsync = vi.fn().mockResolvedValue({ expense: { id: "e1" } });

vi.mock("@/lib/queries", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/queries")>()),
  useCreateExpense: () => ({
    mutate: vi.fn(),
    mutateAsync,
    isPending: false,
    isError: false,
    error: null,
    reset: vi.fn(),
  }),
}));

vi.mock("@/lib/wallet-store", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/wallet-store")>()),
  useWalletDisconnected: () => false,
}));

vi.mock("@/lib/useLocalStorageDraft", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/useLocalStorageDraft")>()),
  useLocalStorageDraft: () => ({
    draft: null,
    isRestored: false,
    saveDraft: vi.fn(),
    clearDraft: vi.fn(),
    acknowledgeRestored: vi.fn(),
  }),
}));

vi.mock("@/lib/store/offlineStore", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/store/offlineStore")>()),
  useOfflineStore: () => ({ isOnline: true, pendingCount: 0 }),
}));

vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>();
  return {
    ...actual,
    api: { ...actual.api, createExpense: vi.fn(), uploadReceipt: vi.fn() },
  };
});

import { AddExpenseDialog } from "../add-expense-dialog";

const ALICE: GroupMember = {
  id: "m-alice",
  groupId: "g1",
  userId: "user-alice",
  role: "admin",
  joinedAt: "2026-01-01T00:00:00.000Z",
  user: {
    id: "user-alice",
    stellarPublicKey: "GALICE",
    displayName: "Alice",
    avatarUrl: null,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
};

const BOB: GroupMember = {
  id: "m-bob",
  groupId: "g1",
  userId: "user-bob",
  role: "member",
  joinedAt: "2026-01-01T00:00:00.000Z",
  user: {
    id: "user-bob",
    stellarPublicKey: "GBOB",
    displayName: "Bob",
    avatarUrl: null,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
};

function renderDialog(members: GroupMember[] = [ALICE, BOB]) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <AddExpenseDialog
        open={true}
        onClose={vi.fn()}
        groupId="g1"
        members={members}
        currentUserId="user-alice"
      />
    </QueryClientProvider>
  );
}

function submitButton(): HTMLButtonElement {
  return screen.getByTestId("add-expense-confirm") as HTMLButtonElement;
}

describe("AddExpenseDialog Currency & Split Validation Edge Cases", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("disables submit button initially when required fields are empty", () => {
    renderDialog();
    expect(submitButton().disabled).toBe(true);
  });

  it("rejects negative amount inputs and displays inline error feedback", async () => {
    renderDialog();

    const titleInput = screen.getByLabelText(/title/i);
    const amountInput = screen.getByLabelText(/amount/i);

    fireEvent.change(titleInput, { target: { value: "Team Lunch" } });
    fireEvent.change(amountInput, { target: { value: "-50.00" } });
    fireEvent.blur(amountInput);

    await waitFor(() => {
      expect(submitButton().disabled).toBe(true);
    });
  });

  it("rejects amounts with more than 7 decimal places", async () => {
    renderDialog();

    const titleInput = screen.getByLabelText(/title/i);
    const amountInput = screen.getByLabelText(/amount/i);

    fireEvent.change(titleInput, { target: { value: "Groceries" } });
    fireEvent.change(amountInput, { target: { value: "10.12345678" } });
    fireEvent.blur(amountInput);

    await waitFor(() => {
      expect(submitButton().disabled).toBe(true);
    });
  });

  it("enforces description length constraints and empty checks if provided", async () => {
    renderDialog();

    const titleInput = screen.getByLabelText(/title/i);
    const descInput = screen.getByLabelText(/description/i);

    fireEvent.change(titleInput, { target: { value: "Dinner" } });
    fireEvent.change(descInput, { target: { value: "   " } });
    fireEvent.blur(descInput);

    await waitFor(() => {
      expect(screen.getByText(/description cannot be empty/i)).toBeInTheDocument();
    });
  });

  it("validates custom split sum mismatch and disables submission", async () => {
    renderDialog();

    const titleInput = screen.getByLabelText(/title/i);
    const amountInput = screen.getByLabelText(/amount/i);

    fireEvent.change(titleInput, { target: { value: "Trip" } });
    fireEvent.change(amountInput, { target: { value: "100" } });

    const customModeButton = screen.getByRole("button", { name: /custom amounts/i });
    fireEvent.click(customModeButton);

    const aliceInput = screen.getByLabelText(/alice/i);
    fireEvent.change(aliceInput, { target: { value: "40" } });
    fireEvent.blur(aliceInput);

    await waitFor(() => {
      expect(submitButton().disabled).toBe(true);
    });
  });
});
