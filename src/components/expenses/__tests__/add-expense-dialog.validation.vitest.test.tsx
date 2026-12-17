import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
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
  useLocalStorageDraft: () => (
    {
      draft: null,
      isRestored: false,
      saveDraft: vi.fn(),
      clearDraft: vi.fn(),
      acknowledgeRestored: vi.fn(),
    }
  ),
}));

vi.mock("@/lib/store/offlineStore", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/store/offlineStore")>()),
  useOfflineStore: () => ({ isOnline: true, pendingCount: 0 }),
}));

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

describe("AddExpenseDialog Validation UI", () => {
  it("disables submit button when required fields are missing or invalid", () => {
    render(
      <AddExpenseDialog
        open={true}
        onClose={vi.fn()}
        groupId="g1"
        members={[ALICE, BOB]}
        currentUserId="user-alice"
      />
    );

    const submitBtn = screen.getByTestId("add-expense-confirm");
    expect(submitBtn).toBeDisabled();
  });

  it("enables submit button once valid title and amount are entered", async () => {
    render(
      <AddExpenseDialog
        open={true}
        onClose={vi.fn()}
        groupId="g1"
        members={[ALICE, BOB]}
        currentUserId="user-alice"
      />
    );

    fireEvent.change(screen.getByLabelText(/Title/i), { target: { value: "Groceries" } });
    fireEvent.change(screen.getByLabelText(/^Amount/i), { target: { value: "50.00" } });

    const submitBtn = screen.getByTestId("add-expense-confirm");
    await waitFor(() => {
      expect(submitBtn).not.toBeDisabled();
    });
  });
});
