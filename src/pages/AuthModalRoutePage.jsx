import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import HomePage from "../pages/HomePage";
import { useAuthModalStore } from "../store/useAuthModalStore";

export default function AuthModalRoutePage({ mode = "login" }) {
  const location = useLocation();
  const openAuthModal = useAuthModalStore((s) => s.openAuthModal);
  const fromPath = location.state?.from || "";

  useEffect(() => {
    openAuthModal(mode, fromPath);
  }, [mode, fromPath, openAuthModal]);

  return <HomePage />;
}
