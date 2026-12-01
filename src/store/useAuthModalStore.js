import { create } from "zustand";

export const useAuthModalStore = create((set) => ({
  open: false,
  mode: "login",
  fromPath: "",

  openAuthModal: (mode = "login", fromPath = "") =>
    set({ open: true, mode, fromPath: fromPath || "" }),

  setAuthMode: (mode) => set({ mode }),

  closeAuthModal: () => set({ open: false }),
}));
