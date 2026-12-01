import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useForm, Controller, useWatch } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import { Alert, Box, Checkbox, Modal } from "@mui/material";
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  MailCheck,
  Phone,
  ShieldCheck,
  User,
  UserPlus,
  X,
} from "lucide-react";
import { useAuthStore } from "../store/useAuthStore";
import { useAuthModalStore } from "../store/useAuthModalStore";
import {
  loginValidationSchema,
  registerValidationSchema,
} from "../validations/schemas";

const forgotSchema = yup.object({
  email: yup
    .string()
    .trim()
    .lowercase()
    .email("Enter a valid registered email address")
    .required("Email is required"),
});

const resetSchema = yup.object({
  email: yup
    .string()
    .trim()
    .lowercase()
    .email("Enter a valid registered email address")
    .required("Email is required"),
  otp: yup
    .string()
    .trim()
    .matches(/^\d{6}$/, "Enter the 6-digit OTP sent to your email")
    .required("6-digit OTP is required"),
  password: yup
    .string()
    .min(8, "Password must be at least 8 characters")
    .matches(/[A-Za-z]/, "Include at least one letter")
    .matches(/[0-9]/, "Include at least one number")
    .required("New password is required"),
  confirm_password: yup
    .string()
    .oneOf([yup.ref("password")], "Passwords must match")
    .required("Confirm new password"),
});

const forgotPasswordOnlySchema = yup.object({
  password: yup
    .string()
    .min(8, "Password must be at least 8 characters")
    .matches(/[A-Za-z]/, "Include at least one letter")
    .matches(/[0-9]/, "Include at least one number")
    .required("New password is required"),
  confirm_password: yup
    .string()
    .oneOf([yup.ref("password")], "Passwords must match")
    .required("Confirm new password"),
});

function OrganicGoldWaveDivider() {
  return (
    <svg
      viewBox="0 0 110 640"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-y-0 -right-px z-20 hidden h-full w-16 md:block"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id="taantiraWaveGold"
          x1="15"
          y1="0"
          x2="72"
          y2="640"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#9B6E30" />
          <stop offset="22%" stopColor="#E7C67F" />
          <stop offset="52%" stopColor="#B88742" />
          <stop offset="82%" stopColor="#F2D79A" />
          <stop offset="100%" stopColor="#AE7B38" />
        </linearGradient>
      </defs>
      <path
        d="M80,0 C44,104 16,192 18,280 C20,378 66,448 64,528 C63,572 44,612 24,640 L110,640 L110,0 Z"
        fill="url(#taantiraWaveGold)"
      />
      <path
        d="M88,0 C52,104 22,192 23,280 C25,378 71,448 70,528 C69,572 58,612 44,640 L110,640 L110,0 Z"
        fill="#FCF7F1"
      />
      <path
        d="M88,0 C52,104 22,192 23,280 C25,378 71,448 70,528 C69,572 58,612 44,640"
        fill="none"
        stroke="url(#taantiraWaveGold)"
        strokeWidth="1.4"
      />
    </svg>
  );
}

function GoogleIconSvg() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1Z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09A6.6 6.6 0 0 1 5.5 12c0-.72.13-1.43.34-2.09V7.07H2.18A11 11 0 0 0 1 12c0 1.77.43 3.45 1.18 4.93l3.66-2.84Z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.07l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38Z"
      />
    </svg>
  );
}

function PasswordVisibilityButton({ visible, onToggle, label = "password" }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={visible ? `Hide ${label}` : `Show ${label}`}
      className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#6F545E] transition hover:bg-[#F5E7E8]/60 hover:text-[#4D1025]"
    >
      {visible ? (
        <EyeOff className="h-4 w-4" strokeWidth={1.6} />
      ) : (
        <Eye className="h-4 w-4" strokeWidth={1.6} />
      )}
    </button>
  );
}

function PillField({ icon: Icon, error, rightElement, ...inputProps }) {
  return (
    <div>
      <div
        className={`flex h-[46px] items-center gap-2.5 rounded-[11px] border bg-white px-3 shadow-[inset_0_1px_2px_rgba(61,16,35,0.03)] transition focus-within:ring-2 ${
          error
            ? "border-[#B3261E] focus-within:border-[#B3261E] focus-within:ring-[#B3261E]/15"
            : "border-[#DDD0C6] focus-within:border-[#7B1E3E] focus-within:ring-[#7B1E3E]/15"
        }`}
      >
        {Icon && (
          <Icon
            className="h-[17px] w-[17px] shrink-0 text-[#6F545E]"
            strokeWidth={1.6}
          />
        )}
        <input
          {...inputProps}
          className="h-full w-full min-w-0 bg-transparent text-[13.5px] text-[#3D1023] placeholder:text-[#7B616A] focus:outline-none"
        />
        {rightElement}
      </div>
      {error && (
        <p className="mt-1 pl-1 text-[11px] font-medium text-[#B3261E]">
          {error}
        </p>
      )}
    </div>
  );
}

export default function AuthModal() {
  const navigate = useNavigate();
  const location = useLocation();
  const login = useAuthStore((s) => s.login);
  const checkEmail = useAuthStore((s) => s.checkEmail);
  const requestRegisterOtp = useAuthStore((s) => s.requestRegisterOtp);
  const registerUser = useAuthStore((s) => s.register);
  const requestForgotPasswordOtp = useAuthStore(
    (s) => s.requestForgotPasswordOtp,
  );
  const verifyForgotPasswordOtp = useAuthStore(
    (s) => s.verifyForgotPasswordOtp,
  );
  const resetPasswordWithOtp = useAuthStore((s) => s.resetPasswordWithOtp);
  const { open, mode, fromPath, setAuthMode, closeAuthModal } =
    useAuthModalStore();

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [serverError, setServerError] = useState("");
  const [socialNotice, setSocialNotice] = useState("");

  const [regStep, setRegStep] = useState("details");
  const [emailCheck, setEmailCheck] = useState({
    status: "idle",
    message: "",
    checkedEmail: "",
  });
  const [pendingRegisterData, setPendingRegisterData] = useState(null);
  const [otpMeta, setOtpMeta] = useState({ devOtp: "", deliveryMode: "" });
  const [otpCooldown, setOtpCooldown] = useState(0);
  const [otpInput, setOtpInput] = useState("");
  const [otpSubmitting, setOtpSubmitting] = useState(false);
  const [resendingOtp, setResendingOtp] = useState(false);

  const [forgotStep, setForgotStep] = useState("email");
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotOtpMeta, setForgotOtpMeta] = useState({
    devOtp: "",
    deliveryMode: "",
  });
  const [forgotOtpInput, setForgotOtpInput] = useState("");
  const [forgotOtpCooldown, setForgotOtpCooldown] = useState(0);
  const [verifyingForgotOtp, setVerifyingForgotOtp] = useState(false);
  const [resendingForgotOtp, setResendingForgotOtp] = useState(false);
  const [resetDone, setResetDone] = useState(false);

  useEffect(() => {
    if (otpCooldown <= 0) return undefined;
    const timer = setTimeout(() => {
      setOtpCooldown((c) => Math.max(0, c - 1));
    }, 1000);
    return () => clearTimeout(timer);
  }, [otpCooldown]);

  useEffect(() => {
    if (forgotOtpCooldown <= 0) return undefined;
    const timer = setTimeout(() => {
      setForgotOtpCooldown((c) => Math.max(0, c - 1));
    }, 1000);
    return () => clearTimeout(timer);
  }, [forgotOtpCooldown]);

  const loginForm = useForm({
    resolver: yupResolver(loginValidationSchema),
    defaultValues: { email: "", password: "" },
  });

  const registerForm = useForm({
    resolver: yupResolver(registerValidationSchema),
    defaultValues: {
      full_name: "",
      email: "",
      phone: "",
      password: "",
      confirm_password: "",
    },
  });

  const forgotForm = useForm({
    resolver: yupResolver(forgotSchema),
    defaultValues: { email: "" },
  });

  const forgotPasswordForm = useForm({
    resolver: yupResolver(forgotPasswordOnlySchema),
    defaultValues: { password: "", confirm_password: "" },
  });

  const resetForm = useForm({
    resolver: yupResolver(resetSchema),
    defaultValues: {
      email: "",
      otp: "",
      password: "",
      confirm_password: "",
    },
  });

  const watchedForgotNewPwd =
    useWatch({ control: forgotPasswordForm.control, name: "password" }) || "";
  const watchedResetPwd =
    useWatch({ control: resetForm.control, name: "password" }) || "";
  const activePwdForMeter =
    mode === "forgot" ? watchedForgotNewPwd : watchedResetPwd;
  const passwordStrength =
    activePwdForMeter.length >= 12 &&
    /[0-9]/.test(activePwdForMeter) &&
    /[^A-Za-z0-9]/.test(activePwdForMeter)
      ? "Strong"
      : activePwdForMeter.length >= 8
        ? "Good"
        : "Minimum 8 chars with letters & numbers";

  const isAuthRoute = [
    "/login",
    "/register",
    "/forgot-password",
    "/reset-password",
    "/admin/login",
    "/delivery/login",
  ].includes(location.pathname);

  const resetAuthFlowState = () => {
    setServerError("");
    setSocialNotice("");
    setResetDone(false);
    setRegStep("details");
    setEmailCheck({ status: "idle", message: "", checkedEmail: "" });
    setPendingRegisterData(null);
    setOtpMeta({ devOtp: "", deliveryMode: "" });
    setOtpInput("");
    setOtpCooldown(0);
    setResendingOtp(false);
    setForgotStep("email");
    setForgotEmail("");
    setForgotOtpMeta({ devOtp: "", deliveryMode: "" });
    setForgotOtpInput("");
    setForgotOtpCooldown(0);
    setVerifyingForgotOtp(false);
    setResendingForgotOtp(false);
    forgotPasswordForm.reset({ password: "", confirm_password: "" });
    setShowPassword(false);
    setShowConfirmPassword(false);
  };

  const handleClose = () => {
    resetAuthFlowState();
    closeAuthModal();
    if (isAuthRoute) {
      navigate("/", { replace: true });
    }
  };

  const switchMode = (nextMode) => {
    resetAuthFlowState();
    setAuthMode(nextMode);
  };

  const navigateAfterAuthSuccess = (user) => {
    const roles = user?.roles || [];
    closeAuthModal();
    resetAuthFlowState();

    if (roles.includes("delivery_partner")) {
      navigate("/delivery/home", { replace: true });
    } else if (roles.some((r) => r !== "customer")) {
      navigate("/admin", { replace: true });
    } else if (
      fromPath &&
      !["/login", "/register", "/forgot-password", "/reset-password"].includes(
        fromPath,
      ) &&
      !fromPath.startsWith("/admin") &&
      !fromPath.startsWith("/delivery")
    ) {
      navigate(fromPath, { replace: true });
    } else if (isAuthRoute) {
      navigate("/account", { replace: true });
    }
  };

  const getAuthErrorMessage = (err, fallback) => {
    if (!err?.response) {
      return "Cannot reach Taantira API server. Please ensure the backend server is running.";
    }
    return err.response?.data?.message || fallback;
  };

  const onLoginSubmit = async (values) => {
    setServerError("");
    setSocialNotice("");
    try {
      const user = await login(values);
      navigateAfterAuthSuccess(user);
    } catch (err) {
      setServerError(
        getAuthErrorMessage(
          err,
          "Unable to sign in right now. Please verify your email and password.",
        ),
      );
    }
  };

  const verifyEmailAvailability = async (rawEmail) => {
    const normalized = String(rawEmail || "")
      .trim()
      .toLowerCase();
    if (!normalized || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
      return null;
    }
    setEmailCheck({
      status: "checking",
      message: "Checking email availability...",
      checkedEmail: normalized,
    });
    try {
      const result = await checkEmail(normalized);
      if (result?.exists) {
        setEmailCheck({
          status: "exists",
          message:
            result.message ||
            "This email is already registered with Taantira. Please sign in.",
          checkedEmail: normalized,
        });
        return false;
      }
      setEmailCheck({
        status: "available",
        message: "Email verified & available for OTP",
        checkedEmail: normalized,
      });
      return true;
    } catch (err) {
      setEmailCheck({
        status: "invalid",
        message: getAuthErrorMessage(
          err,
          "Please enter a valid deliverable email address.",
        ),
        checkedEmail: normalized,
      });
      return false;
    }
  };

  const onRequestOtpSubmit = async (values) => {
    setServerError("");
    setSocialNotice("");
    const normalizedEmail = String(values.email || "")
      .trim()
      .toLowerCase();
    try {
      const res = await requestRegisterOtp({
        full_name: values.full_name,
        email: normalizedEmail,
        phone: values.phone,
        password: values.password,
      });
      setPendingRegisterData({
        full_name: values.full_name,
        email: normalizedEmail,
        phone: values.phone,
        password: values.password,
      });
      setEmailCheck({
        status: "available",
        message: "Email verified & available for OTP",
        checkedEmail: normalizedEmail,
      });
      setOtpMeta({
        devOtp: res?.devOtp || "",
        deliveryMode: res?.deliveryMode || "",
      });
      setOtpCooldown(res?.resendCooldownSeconds || 30);
      setOtpInput("");
      setRegStep("otp");
    } catch (err) {
      const code = err.response?.data?.code;
      const msg = getAuthErrorMessage(
        err,
        "Unable to send verification code. Please check your email and try again.",
      );
      if (
        code === "OTP_COOLDOWN" &&
        pendingRegisterData?.email === normalizedEmail
      ) {
        setPendingRegisterData({
          full_name: values.full_name,
          email: normalizedEmail,
          phone: values.phone,
          password: values.password,
        });
        setSocialNotice(msg);
        setRegStep("otp");
        return;
      }
      if (code === "EMAIL_EXISTS") {
        setEmailCheck({
          status: "exists",
          message: msg,
          checkedEmail: normalizedEmail,
        });
        registerForm.setError("email", { type: "server", message: msg });
      } else if (code === "PHONE_EXISTS") {
        registerForm.setError("phone", { type: "server", message: msg });
      } else if (
        code === "DISPOSABLE_EMAIL_NOT_ALLOWED" ||
        code === "INVALID_EMAIL_DOMAIN" ||
        code === "INVALID_EMAIL"
      ) {
        setEmailCheck({
          status: "invalid",
          message: msg,
          checkedEmail: normalizedEmail,
        });
        registerForm.setError("email", { type: "server", message: msg });
      }
      setServerError(msg);
    }
  };

  const handleResendOtp = async () => {
    if (!pendingRegisterData || otpCooldown > 0 || resendingOtp) return;
    setServerError("");
    setSocialNotice("");
    setResendingOtp(true);
    try {
      const res = await requestRegisterOtp(pendingRegisterData);
      setOtpMeta({
        devOtp: res?.devOtp || "",
        deliveryMode: res?.deliveryMode || "",
      });
      setOtpInput("");
      setOtpCooldown(res?.resendCooldownSeconds || 30);
      setSocialNotice(
        res?.deliveryMode === "smtp"
          ? `A fresh 6-digit verification email has been sent to ${pendingRegisterData.email}.`
          : `A new 6-digit verification code was generated for ${pendingRegisterData.email}.`,
      );
    } catch (err) {
      setServerError(
        getAuthErrorMessage(err, "Unable to resend OTP right now."),
      );
    } finally {
      setResendingOtp(false);
    }
  };

  const onVerifyOtpSubmit = async (e) => {
    e.preventDefault();
    if (!pendingRegisterData) return;
    setServerError("");
    setSocialNotice("");
    const cleanedOtp = otpInput.trim();
    if (!/^\d{6}$/.test(cleanedOtp)) {
      setServerError(
        "Please enter the valid 6-digit verification OTP sent to your email.",
      );
      return;
    }
    setOtpSubmitting(true);
    try {
      const user = await registerUser({
        ...pendingRegisterData,
        otp: cleanedOtp,
      });
      navigateAfterAuthSuccess(user);
    } catch (err) {
      setServerError(
        getAuthErrorMessage(
          err,
          "Verification code could not be validated. Please check the code or request a new OTP.",
        ),
      );
    } finally {
      setOtpSubmitting(false);
    }
  };

  const onForgotSubmit = async (values) => {
    setServerError("");
    setSocialNotice("");
    const normalizedEmail = String(values.email || "")
      .trim()
      .toLowerCase();
    try {
      const res = await requestForgotPasswordOtp(normalizedEmail);
      setForgotEmail(normalizedEmail);
      setForgotOtpMeta({
        devOtp: res?.devOtp || "",
        deliveryMode: res?.deliveryMode || "",
      });
      setForgotOtpInput("");
      setForgotOtpCooldown(res?.resendCooldownSeconds || 30);
      setForgotStep("otp");
    } catch (err) {
      setServerError(
        getAuthErrorMessage(
          err,
          "Unable to send password reset OTP. Please verify your registered email.",
        ),
      );
    }
  };

  const handleResendForgotOtp = async () => {
    if (!forgotEmail || forgotOtpCooldown > 0 || resendingForgotOtp) return;
    setServerError("");
    setSocialNotice("");
    setResendingForgotOtp(true);
    try {
      const res = await requestForgotPasswordOtp(forgotEmail);
      setForgotOtpMeta({
        devOtp: res?.devOtp || "",
        deliveryMode: res?.deliveryMode || "",
      });
      setForgotOtpInput("");
      setForgotOtpCooldown(res?.resendCooldownSeconds || 30);
      setSocialNotice(
        res?.deliveryMode === "smtp"
          ? `A fresh 6-digit password reset OTP has been sent to ${forgotEmail}.`
          : `A new 6-digit password reset code was generated for ${forgotEmail}.`,
      );
    } catch (err) {
      setServerError(
        getAuthErrorMessage(err, "Unable to resend reset OTP right now."),
      );
    } finally {
      setResendingForgotOtp(false);
    }
  };

  const onVerifyForgotOtpSubmit = async (e) => {
    e.preventDefault();
    if (!forgotEmail) return;
    setServerError("");
    setSocialNotice("");
    const cleanedOtp = forgotOtpInput.trim();
    if (!/^\d{6}$/.test(cleanedOtp)) {
      setServerError("Please enter the 6-digit OTP sent to your email.");
      return;
    }
    setVerifyingForgotOtp(true);
    try {
      await verifyForgotPasswordOtp({ email: forgotEmail, otp: cleanedOtp });
      forgotPasswordForm.reset({ password: "", confirm_password: "" });
      setForgotStep("password");
    } catch (err) {
      setServerError(
        getAuthErrorMessage(
          err,
          "Invalid or expired verification OTP. Please check the code or request a new OTP.",
        ),
      );
    } finally {
      setVerifyingForgotOtp(false);
    }
  };

  const onForgotUpdatePasswordSubmit = async (values) => {
    setServerError("");
    setSocialNotice("");
    try {
      await resetPasswordWithOtp({
        email: forgotEmail,
        otp: forgotOtpInput.trim(),
        password: values.password,
      });
      loginForm.setValue("email", forgotEmail);
      setForgotStep("done");
    } catch (err) {
      setServerError(
        getAuthErrorMessage(
          err,
          "Unable to update password. Please verify your OTP and try again.",
        ),
      );
    }
  };

  const onResetSubmit = async (values) => {
    setServerError("");
    setSocialNotice("");
    const normalizedEmail = String(values.email || "")
      .trim()
      .toLowerCase();
    try {
      await resetPasswordWithOtp({
        email: normalizedEmail,
        otp: values.otp.trim(),
        password: values.password,
      });
      loginForm.setValue("email", normalizedEmail);
      setResetDone(true);
    } catch (err) {
      setServerError(
        getAuthErrorMessage(
          err,
          "Unable to verify OTP and update password. Please check your email and 6-digit OTP.",
        ),
      );
    }
  };

  const handleSocialPlaceholder = (provider) => {
    setServerError("");
    setSocialNotice(
      `${provider} sign-in is not yet linked to your store OAuth app. Please continue with your Taantira email and password.`,
    );
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      aria-labelledby="taantira-auth-modal-title"
      slotProps={{
        backdrop: {
          className: "bg-[#2A0914]/75 backdrop-blur-md",
        },
      }}
      className="flex items-center justify-center p-3 sm:p-5"
    >
      <Box className="relative flex max-h-[94vh] w-full max-w-[940px] flex-col overflow-y-auto rounded-[8px] border border-[#CAA15D]/75 bg-[#FCF7F1] text-[#3D1023] shadow-[0_28px_80px_-14px_rgba(30,5,14,0.72)] outline-none md:min-h-[615px] md:flex-row md:overflow-hidden">
        <div className="relative min-h-[280px] overflow-hidden bg-[#FCF7F1] md:w-[48%] md:min-h-[615px]">
          <img
            src="/assets/auth-hero-model.jpg"
            alt="Taantira Handloom Sarees & Heritage Jewellery"
            className="h-full w-full object-cover object-[50%_28%] md:object-center"
          />

          <OrganicGoldWaveDivider />
        </div>

        <div className="relative flex flex-1 flex-col justify-center bg-[#FCF7F1] px-6 py-5 sm:px-10 sm:py-6 md:w-[52%] md:pl-7 md:pr-11">
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close modal"
            className="absolute right-4 top-4 z-30 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#E5D8CD] bg-white text-[#4E1227] shadow-[0_2px_8px_rgba(61,16,35,0.08)] transition hover:bg-[#F6EEE6] sm:right-5 sm:top-5"
          >
            <X className="h-4 w-4" strokeWidth={1.8} />
          </button>

          <div className="relative z-10 mx-auto w-full max-w-[400px]">
            <div className="mb-3.5 flex justify-center">
              <img
                src="/assets/taantira-logo-horizontal.png"
                alt="TAANTIRA - A Thread That Connects Indian Heritage"
                className="h-auto w-[235px] object-contain sm:w-[270px]"
              />
            </div>

            {(mode === "login" || mode === "register") && (
              <div className="mb-4 flex justify-center">
                <div className="inline-flex items-center rounded-full border border-[#D8BC8E]/80 bg-[#FFFDF9] p-1 shadow-[0_2px_10px_rgba(61,16,35,0.05)]">
                  <button
                    type="button"
                    onClick={() => switchMode("login")}
                    className={`cursor-pointer rounded-full px-6 py-1.5 text-[13.5px] font-medium transition ${
                      mode === "login"
                        ? "bg-gradient-to-b from-[#7B1E3E] to-[#4E0E23] text-[#FFF9F2] shadow-sm"
                        : "text-[#3E1324] hover:text-[#641B32]"
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => switchMode("register")}
                    className={`cursor-pointer rounded-full px-5 py-1.5 text-[13.5px] font-medium transition ${
                      mode === "register"
                        ? "bg-gradient-to-b from-[#7B1E3E] to-[#4E0E23] text-[#FFF9F2] shadow-sm"
                        : "text-[#3E1324] hover:text-[#641B32]"
                    }`}
                  >
                    Create Account
                  </button>
                </div>
              </div>
            )}

            {serverError && (
              <Alert severity="error" className="mb-3.5 rounded-xl text-xs">
                {serverError}
              </Alert>
            )}

            {socialNotice && (
              <Alert severity="info" className="mb-3.5 rounded-xl text-xs">
                {socialNotice}
              </Alert>
            )}

            {mode === "login" && (
              <div>
                <h1
                  id="taantira-auth-modal-title"
                  className="text-center font-['Playfair_Display',Georgia,serif] text-[30px] font-medium leading-tight tracking-tight text-[#4D1025] sm:text-[34px]"
                >
                  Welcome Back
                </h1>
                <p className="mt-1 text-center text-[13px] text-[#5B2A3C]/85">
                  Sign in to your Taantira account
                </p>

                <form
                  onSubmit={loginForm.handleSubmit(onLoginSubmit)}
                  className="mt-4 flex flex-col gap-3"
                >
                  <Controller
                    name="email"
                    control={loginForm.control}
                    render={({ field }) => (
                      <PillField
                        {...field}
                        icon={Mail}
                        type="email"
                        autoComplete="email"
                        placeholder="Email Address"
                        aria-label="Email Address"
                        error={loginForm.formState.errors.email?.message}
                      />
                    )}
                  />

                  <Controller
                    name="password"
                    control={loginForm.control}
                    render={({ field }) => (
                      <PillField
                        {...field}
                        icon={Lock}
                        type={showPassword ? "text" : "password"}
                        autoComplete="current-password"
                        placeholder="Password"
                        aria-label="Password"
                        error={loginForm.formState.errors.password?.message}
                        rightElement={
                          <PasswordVisibilityButton
                            visible={showPassword}
                            onToggle={() => setShowPassword((s) => !s)}
                            label="password"
                          />
                        }
                      />
                    )}
                  />

                  <div className="flex items-center justify-between pt-0.5 text-[13px]">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-[#3E1324]">
                      <Checkbox
                        size="small"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="p-0.5 text-[#6F545E] [&.Mui-checked]:text-[#6B1935]"
                      />
                      <span>Remember me</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        const typed = loginForm.getValues("email");
                        switchMode("forgot");
                        if (typed) forgotForm.setValue("email", typed);
                      }}
                      className="cursor-pointer font-medium text-[#7B1E3E] hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={loginForm.formState.isSubmitting}
                    className="mt-1.5 flex h-[47px] w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#7B1E3E] to-[#521026] text-[15px] font-semibold text-[#FFF9F2] shadow-[0_10px_22px_-8px_rgba(82,16,38,0.65)] transition hover:from-[#872345] hover:to-[#5C132B] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <Lock className="h-4 w-4" strokeWidth={1.9} />
                    <span>
                      {loginForm.formState.isSubmitting
                        ? "Signing In..."
                        : "Sign In"}
                    </span>
                  </button>
                </form>

                <div className="mt-4 flex items-center gap-3">
                  <div className="h-px flex-1 bg-[#E5DAD0]" />
                  <span className="text-[12.5px] text-[#6F545E]">
                    or continue with
                  </span>
                  <div className="h-px flex-1 bg-[#E5DAD0]" />
                </div>

                <div className="mt-3">
                  <button
                    type="button"
                    aria-label="Continue with Google"
                    onClick={() => handleSocialPlaceholder("Google")}
                    className="flex h-[45px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-full border border-[#DDD0C6] bg-white text-[14px] font-medium text-[#3D1023] shadow-[0_3px_10px_rgba(61,16,35,0.06)] transition hover:-translate-y-0.5 hover:border-[#CAA15D] hover:bg-[#FFFDF9]"
                  >
                    <GoogleIconSvg />
                    <span>Continue with Google</span>
                  </button>
                </div>

                <p className="mt-4 text-center text-[13.5px] text-[#3D1023]">
                  New to Taantira?{" "}
                  <button
                    type="button"
                    onClick={() => switchMode("register")}
                    className="cursor-pointer font-semibold text-[#681934] underline underline-offset-4 hover:text-[#4D1025]"
                  >
                    Create Account
                  </button>
                </p>
              </div>
            )}

            {mode === "register" && regStep === "details" && (
              <div>
                <h1
                  id="taantira-auth-modal-title"
                  className="text-center font-['Playfair_Display',Georgia,serif] text-[30px] font-medium leading-tight tracking-tight text-[#4D1025] sm:text-[33px]"
                >
                  Create Account
                </h1>
                <p className="mt-1 text-center text-[13px] text-[#5B2A3C]/85">
                  Verify your email via OTP to create your Taantira shopper
                  account
                </p>

                <form
                  onSubmit={registerForm.handleSubmit(onRequestOtpSubmit)}
                  className="mt-4 flex flex-col gap-3"
                >
                  <Controller
                    name="full_name"
                    control={registerForm.control}
                    render={({ field }) => (
                      <PillField
                        {...field}
                        icon={User}
                        placeholder="Full Name"
                        aria-label="Full Name"
                        error={registerForm.formState.errors.full_name?.message}
                      />
                    )}
                  />

                  <Controller
                    name="email"
                    control={registerForm.control}
                    render={({ field }) => {
                      const currentNormalized = String(field.value || "")
                        .trim()
                        .toLowerCase();
                      const isCurrentChecked =
                        currentNormalized &&
                        currentNormalized === emailCheck.checkedEmail;
                      const showExistsWarning =
                        isCurrentChecked && emailCheck.status === "exists";
                      const showInvalidWarning =
                        isCurrentChecked && emailCheck.status === "invalid";
                      const showAvailableBadge =
                        isCurrentChecked && emailCheck.status === "available";

                      return (
                        <div>
                          <PillField
                            {...field}
                            onChange={(e) => {
                              field.onChange(e);
                              if (emailCheck.status !== "idle") {
                                setEmailCheck({
                                  status: "idle",
                                  message: "",
                                  checkedEmail: "",
                                });
                              }
                            }}
                            onBlur={(e) => {
                              field.onBlur(e);
                              verifyEmailAvailability(e.target.value);
                            }}
                            icon={Mail}
                            type="email"
                            placeholder="Email Address"
                            aria-label="Email Address"
                            error={
                              registerForm.formState.errors.email?.message ||
                              (showExistsWarning || showInvalidWarning
                                ? emailCheck.message
                                : undefined)
                            }
                            rightElement={
                              showAvailableBadge ? (
                                <CheckCircle2
                                  className="h-4 w-4 shrink-0 text-emerald-700"
                                  aria-label="Email verified and available"
                                />
                              ) : (
                                <button
                                  type="button"
                                  onClick={() =>
                                    verifyEmailAvailability(field.value)
                                  }
                                  disabled={emailCheck.status === "checking"}
                                  className="shrink-0 cursor-pointer rounded-full bg-[#F5E7E8] px-2.5 py-1 text-[11px] font-semibold text-[#641B32] transition hover:bg-[#EAD4D6] disabled:opacity-60"
                                >
                                  {emailCheck.status === "checking"
                                    ? "Checking"
                                    : "Check"}
                                </button>
                              )
                            }
                          />
                          {showAvailableBadge && (
                            <p className="mt-1 pl-1 text-[11px] font-medium text-emerald-700">
                              {emailCheck.message}
                            </p>
                          )}
                          {showExistsWarning && (
                            <div className="mt-1 pl-1">
                              <button
                                type="button"
                                onClick={() => {
                                  loginForm.setValue(
                                    "email",
                                    currentNormalized,
                                  );
                                  switchMode("login");
                                }}
                                className="cursor-pointer text-[11.5px] font-semibold text-[#641B32] underline underline-offset-2 hover:text-[#3D1023]"
                              >
                                Use this email to Sign In instead
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    }}
                  />

                  <Controller
                    name="phone"
                    control={registerForm.control}
                    render={({ field }) => (
                      <PillField
                        {...field}
                        icon={Phone}
                        placeholder="Mobile Number"
                        aria-label="Mobile Number"
                        error={registerForm.formState.errors.phone?.message}
                      />
                    )}
                  />

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Controller
                      name="password"
                      control={registerForm.control}
                      render={({ field }) => (
                        <PillField
                          {...field}
                          icon={Lock}
                          type={showPassword ? "text" : "password"}
                          placeholder="Password"
                          aria-label="Password (minimum 8 characters)"
                          error={
                            registerForm.formState.errors.password?.message
                          }
                          rightElement={
                            <PasswordVisibilityButton
                              visible={showPassword}
                              onToggle={() => setShowPassword((s) => !s)}
                              label="password"
                            />
                          }
                        />
                      )}
                    />
                    <Controller
                      name="confirm_password"
                      control={registerForm.control}
                      render={({ field }) => (
                        <PillField
                          {...field}
                          icon={ShieldCheck}
                          type={showConfirmPassword ? "text" : "password"}
                          placeholder="Confirm Password"
                          aria-label="Confirm Password"
                          error={
                            registerForm.formState.errors.confirm_password
                              ?.message
                          }
                          rightElement={
                            <PasswordVisibilityButton
                              visible={showConfirmPassword}
                              onToggle={() => setShowConfirmPassword((s) => !s)}
                              label="confirm password"
                            />
                          }
                        />
                      )}
                    />
                  </div>
                  <p className="-mt-1 pl-1 text-[11px] text-[#6F545E]">
                    Password must be at least 8 characters.
                  </p>

                  <button
                    type="submit"
                    disabled={
                      registerForm.formState.isSubmitting ||
                      emailCheck.status === "exists"
                    }
                    className="mt-1 flex h-[47px] w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#7B1E3E] to-[#521026] text-[15px] font-semibold text-[#FFF9F2] shadow-[0_10px_22px_-8px_rgba(82,16,38,0.65)] transition hover:from-[#872345] hover:to-[#5C132B] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <MailCheck className="h-4 w-4" strokeWidth={1.9} />
                    <span>
                      {registerForm.formState.isSubmitting
                        ? "Sending Verification OTP..."
                        : "Verify Email & Send OTP"}
                    </span>
                  </button>
                </form>

                <p className="mt-4 text-center text-[13.5px] text-[#3D1023]">
                  Already have an account?{" "}
                  <button
                    type="button"
                    onClick={() => switchMode("login")}
                    className="cursor-pointer font-semibold text-[#681934] underline underline-offset-4 hover:text-[#4D1025]"
                  >
                    Sign In
                  </button>
                </p>
              </div>
            )}

            {mode === "register" &&
              regStep === "otp" &&
              pendingRegisterData && (
                <div>
                  <button
                    type="button"
                    onClick={() => {
                      setServerError("");
                      setSocialNotice("");
                      setRegStep("details");
                    }}
                    className="inline-flex cursor-pointer items-center gap-1.5 text-[12.5px] font-medium text-[#7B1E3E] hover:underline"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" /> Edit email or details
                  </button>

                  <h1
                    id="taantira-auth-modal-title"
                    className="mt-3 text-center font-['Playfair_Display',Georgia,serif] text-[28px] font-medium leading-tight tracking-tight text-[#4D1025] sm:text-[31px]"
                  >
                    Verify Email OTP
                  </h1>
                  {otpMeta.deliveryMode === "dev_preview" ? (
                    <Alert
                      severity="warning"
                      className="mt-3 rounded-xl text-xs"
                    >
                      SMTP email credentials are not configured in{" "}
                      <code>backend/.env</code> yet, so no real inbox email was
                      sent. Local preview OTP:{" "}
                      <strong className="tracking-widest">
                        {otpMeta.devOtp}
                      </strong>
                    </Alert>
                  ) : (
                    <p className="mt-1.5 text-center text-[13px] text-[#5B2A3C]/85">
                      Enter the 6-digit verification code emailed to{" "}
                      <strong className="font-semibold text-[#3D1023]">
                        {pendingRegisterData.email}
                      </strong>{" "}
                      (check spam/promotions if not in inbox).
                    </p>
                  )}

                  <form
                    onSubmit={onVerifyOtpSubmit}
                    className="mt-5 flex flex-col gap-3.5"
                  >
                    <PillField
                      icon={KeyRound}
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={otpInput}
                      onChange={(e) =>
                        setOtpInput(
                          e.target.value.replace(/\D/g, "").slice(0, 6),
                        )
                      }
                      placeholder="Enter 6-digit OTP"
                      aria-label="Email Verification OTP"
                    />

                    <button
                      type="submit"
                      disabled={otpSubmitting}
                      className="flex h-[47px] w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#7B1E3E] to-[#521026] text-[15px] font-semibold text-[#FFF9F2] shadow-[0_10px_22px_-8px_rgba(82,16,38,0.65)] transition hover:from-[#872345] hover:to-[#5C132B] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <UserPlus className="h-4 w-4" strokeWidth={1.9} />
                      <span>
                        {otpSubmitting
                          ? "Verifying & Creating Account..."
                          : "Verify OTP & Create Account"}
                      </span>
                    </button>
                  </form>

                  <div className="mt-4 flex items-center justify-between text-[12.5px] text-[#5B2A3C]">
                    <span>Didn&apos;t receive the email?</span>
                    <button
                      type="button"
                      onClick={handleResendOtp}
                      disabled={otpCooldown > 0 || resendingOtp}
                      className="cursor-pointer font-semibold text-[#641B32] underline underline-offset-4 hover:text-[#3D1023] disabled:cursor-not-allowed disabled:no-underline disabled:opacity-50"
                    >
                      {resendingOtp
                        ? "Sending OTP..."
                        : otpCooldown > 0
                          ? `Resend OTP in ${otpCooldown}s`
                          : "Resend OTP"}
                    </button>
                  </div>
                </div>
              )}

            {mode === "forgot" && (
              <div>
                <button
                  type="button"
                  onClick={() => {
                    if (forgotStep === "otp") {
                      setServerError("");
                      setSocialNotice("");
                      setForgotStep("email");
                    } else if (forgotStep === "password") {
                      setServerError("");
                      setSocialNotice("");
                      setForgotStep("otp");
                    } else {
                      switchMode("login");
                    }
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 text-[13px] font-medium text-[#7B1E3E] hover:underline"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  {forgotStep === "otp"
                    ? "Change Email Address"
                    : forgotStep === "password"
                      ? "Back to OTP Verification"
                      : "Back to Sign In"}
                </button>

                <div className="mt-4 flex items-center justify-center gap-2">
                  <KeyRound className="h-5 w-5 text-[#C39A52]" />
                  <h1
                    id="taantira-auth-modal-title"
                    className="font-['Playfair_Display',Georgia,serif] text-[28px] font-medium text-[#4D1025] sm:text-[30px]"
                  >
                    {forgotStep === "otp"
                      ? "Verify Reset OTP"
                      : forgotStep === "password"
                        ? "Set New Password"
                        : forgotStep === "done"
                          ? "Password Updated"
                          : "Forgot Password"}
                  </h1>
                </div>

                {forgotStep === "email" && (
                  <>
                    <p className="mt-1.5 text-center text-[13px] text-[#5B2A3C]/85">
                      Enter your registered email address to receive a 6-digit
                      password reset OTP.
                    </p>
                    <form
                      onSubmit={forgotForm.handleSubmit(onForgotSubmit)}
                      className="mt-5 flex flex-col gap-4"
                    >
                      <Controller
                        name="email"
                        control={forgotForm.control}
                        render={({ field }) => (
                          <PillField
                            {...field}
                            icon={Mail}
                            type="email"
                            placeholder="Registered Email Address"
                            aria-label="Registered Email Address"
                            error={forgotForm.formState.errors.email?.message}
                          />
                        )}
                      />
                      <button
                        type="submit"
                        disabled={forgotForm.formState.isSubmitting}
                        className="flex h-[47px] w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#7B1E3E] to-[#521026] text-[15px] font-semibold text-[#FFF9F2] shadow-[0_10px_22px_-8px_rgba(82,16,38,0.65)] transition hover:from-[#872345] hover:to-[#5C132B] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <MailCheck className="h-4 w-4" strokeWidth={1.9} />
                        <span>
                          {forgotForm.formState.isSubmitting
                            ? "Sending Reset OTP..."
                            : "Send Reset OTP"}
                        </span>
                      </button>
                    </form>
                  </>
                )}

                {forgotStep === "otp" && (
                  <>
                    {forgotOtpMeta.deliveryMode === "dev_preview" ? (
                      <Alert
                        severity="warning"
                        className="mt-3 rounded-xl text-xs"
                      >
                        SMTP credentials not active in <code>backend/.env</code>
                        . Local preview OTP:{" "}
                        <strong className="tracking-widest">
                          {forgotOtpMeta.devOtp}
                        </strong>
                      </Alert>
                    ) : (
                      <p className="mt-1.5 text-center text-[13px] text-[#5B2A3C]/85">
                        Enter the 6-digit password reset code emailed to{" "}
                        <strong className="font-semibold text-[#3D1023]">
                          {forgotEmail}
                        </strong>
                        .
                      </p>
                    )}

                    <form
                      onSubmit={onVerifyForgotOtpSubmit}
                      className="mt-5 flex flex-col gap-3.5"
                    >
                      <PillField
                        icon={KeyRound}
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={forgotOtpInput}
                        onChange={(e) =>
                          setForgotOtpInput(
                            e.target.value.replace(/\D/g, "").slice(0, 6),
                          )
                        }
                        placeholder="Enter 6-digit OTP"
                        aria-label="Password Reset OTP"
                      />

                      <button
                        type="submit"
                        disabled={verifyingForgotOtp}
                        className="flex h-[47px] w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#7B1E3E] to-[#521026] text-[15px] font-semibold text-[#FFF9F2] shadow-[0_10px_22px_-8px_rgba(82,16,38,0.65)] transition hover:from-[#872345] hover:to-[#5C132B] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <ShieldCheck className="h-4 w-4" strokeWidth={1.9} />
                        <span>
                          {verifyingForgotOtp
                            ? "Verifying OTP..."
                            : "Verify OTP"}
                        </span>
                      </button>
                    </form>

                    <div className="mt-4 flex items-center justify-between text-[12.5px] text-[#5B2A3C]">
                      <span>Didn&apos;t receive the OTP?</span>
                      <button
                        type="button"
                        onClick={handleResendForgotOtp}
                        disabled={forgotOtpCooldown > 0 || resendingForgotOtp}
                        className="cursor-pointer font-semibold text-[#641B32] underline underline-offset-4 hover:text-[#3D1023] disabled:cursor-not-allowed disabled:no-underline disabled:opacity-50"
                      >
                        {resendingForgotOtp
                          ? "Sending OTP..."
                          : forgotOtpCooldown > 0
                            ? `Resend OTP in ${forgotOtpCooldown}s`
                            : "Resend OTP"}
                      </button>
                    </div>
                  </>
                )}

                {forgotStep === "password" && (
                  <>
                    <Alert
                      severity="success"
                      className="mt-3 rounded-xl text-xs"
                    >
                      OTP verified for <strong>{forgotEmail}</strong>. Create a
                      strong new password below.
                    </Alert>
                    <form
                      onSubmit={forgotPasswordForm.handleSubmit(
                        onForgotUpdatePasswordSubmit,
                      )}
                      className="mt-4 flex flex-col gap-3"
                    >
                      <Controller
                        name="password"
                        control={forgotPasswordForm.control}
                        render={({ field }) => (
                          <div>
                            <PillField
                              {...field}
                              icon={Lock}
                              type={showPassword ? "text" : "password"}
                              placeholder="New Password"
                              aria-label="New Password"
                              error={
                                forgotPasswordForm.formState.errors.password
                                  ?.message
                              }
                              rightElement={
                                <PasswordVisibilityButton
                                  visible={showPassword}
                                  onToggle={() => setShowPassword((s) => !s)}
                                  label="new password"
                                />
                              }
                            />
                            {!forgotPasswordForm.formState.errors.password && (
                              <p className="mt-1 pl-1 text-[11px] text-[#6F545E]">
                                Strength: {passwordStrength}
                              </p>
                            )}
                          </div>
                        )}
                      />
                      <Controller
                        name="confirm_password"
                        control={forgotPasswordForm.control}
                        render={({ field }) => (
                          <PillField
                            {...field}
                            icon={ShieldCheck}
                            type={showConfirmPassword ? "text" : "password"}
                            placeholder="Confirm New Password"
                            aria-label="Confirm New Password"
                            error={
                              forgotPasswordForm.formState.errors
                                .confirm_password?.message
                            }
                            rightElement={
                              <PasswordVisibilityButton
                                visible={showConfirmPassword}
                                onToggle={() =>
                                  setShowConfirmPassword((s) => !s)
                                }
                                label="confirm new password"
                              />
                            }
                          />
                        )}
                      />
                      <button
                        type="submit"
                        disabled={forgotPasswordForm.formState.isSubmitting}
                        className="mt-1 flex h-[47px] w-full cursor-pointer items-center justify-center rounded-full bg-gradient-to-b from-[#7B1E3E] to-[#521026] text-[15px] font-semibold text-[#FFF9F2] shadow-[0_10px_22px_-8px_rgba(82,16,38,0.65)] transition hover:from-[#872345] hover:to-[#5C132B] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {forgotPasswordForm.formState.isSubmitting
                          ? "Updating Password..."
                          : "Update Password"}
                      </button>
                    </form>
                  </>
                )}

                {forgotStep === "done" && (
                  <div className="mt-5 space-y-4">
                    <Alert
                      severity="success"
                      icon={<CheckCircle2 className="h-4 w-4" />}
                      className="rounded-xl text-xs"
                    >
                      Your password for <strong>{forgotEmail}</strong> has been
                      updated in our database. You can now sign in with your new
                      password.
                    </Alert>
                    <button
                      type="button"
                      onClick={() => switchMode("login")}
                      className="flex h-[47px] w-full cursor-pointer items-center justify-center rounded-full bg-gradient-to-b from-[#7B1E3E] to-[#521026] text-[15px] font-semibold text-[#FFF9F2] shadow-md"
                    >
                      Sign In with New Password
                    </button>
                  </div>
                )}
              </div>
            )}

            {mode === "reset" && (
              <div>
                <button
                  type="button"
                  onClick={() => switchMode("login")}
                  className="inline-flex cursor-pointer items-center gap-1.5 text-[13px] font-medium text-[#7B1E3E] hover:underline"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Back to Sign In
                </button>
                <h1
                  id="taantira-auth-modal-title"
                  className="mt-4 text-center font-['Playfair_Display',Georgia,serif] text-[30px] font-medium text-[#4D1025]"
                >
                  Reset Password
                </h1>
                <p className="mt-1.5 text-center text-[13px] text-[#5B2A3C]/85">
                  Enter your registered email, 6-digit OTP, and choose a new
                  password.
                </p>

                {resetDone ? (
                  <div className="mt-6 space-y-4">
                    <Alert
                      severity="success"
                      icon={<CheckCircle2 className="h-4 w-4" />}
                      className="rounded-xl text-xs"
                    >
                      Your password has been updated. Sign in below using your
                      new password.
                    </Alert>
                    <button
                      type="button"
                      onClick={() => switchMode("login")}
                      className="flex h-[45px] w-full cursor-pointer items-center justify-center rounded-full bg-gradient-to-b from-[#7B1E3E] to-[#521026] text-[14px] font-semibold text-[#FFF9F2] shadow-md"
                    >
                      Sign In Now
                    </button>
                  </div>
                ) : (
                  <form
                    onSubmit={resetForm.handleSubmit(onResetSubmit)}
                    className="mt-5 flex flex-col gap-3"
                  >
                    <Controller
                      name="email"
                      control={resetForm.control}
                      render={({ field }) => (
                        <PillField
                          {...field}
                          icon={Mail}
                          type="email"
                          placeholder="Registered Email Address"
                          aria-label="Registered Email Address"
                          error={resetForm.formState.errors.email?.message}
                        />
                      )}
                    />
                    <Controller
                      name="otp"
                      control={resetForm.control}
                      render={({ field }) => (
                        <PillField
                          {...field}
                          onChange={(e) =>
                            field.onChange(
                              e.target.value.replace(/\D/g, "").slice(0, 6),
                            )
                          }
                          icon={KeyRound}
                          inputMode="numeric"
                          maxLength={6}
                          placeholder="6-Digit Reset OTP"
                          aria-label="6-Digit Reset OTP"
                          error={resetForm.formState.errors.otp?.message}
                        />
                      )}
                    />
                    <Controller
                      name="password"
                      control={resetForm.control}
                      render={({ field }) => (
                        <div>
                          <PillField
                            {...field}
                            icon={Lock}
                            type={showPassword ? "text" : "password"}
                            placeholder="New Password"
                            aria-label="New Password"
                            error={resetForm.formState.errors.password?.message}
                            rightElement={
                              <PasswordVisibilityButton
                                visible={showPassword}
                                onToggle={() => setShowPassword((s) => !s)}
                                label="new password"
                              />
                            }
                          />
                          {!resetForm.formState.errors.password && (
                            <p className="mt-1 pl-1 text-[11px] text-[#6F545E]">
                              Strength: {passwordStrength}
                            </p>
                          )}
                        </div>
                      )}
                    />
                    <Controller
                      name="confirm_password"
                      control={resetForm.control}
                      render={({ field }) => (
                        <PillField
                          {...field}
                          icon={ShieldCheck}
                          type={showConfirmPassword ? "text" : "password"}
                          placeholder="Confirm New Password"
                          aria-label="Confirm New Password"
                          error={
                            resetForm.formState.errors.confirm_password?.message
                          }
                          rightElement={
                            <PasswordVisibilityButton
                              visible={showConfirmPassword}
                              onToggle={() =>
                                setShowConfirmPassword((s) => !s)
                              }
                              label="confirm new password"
                            />
                          }
                        />
                      )}
                    />
                    <button
                      type="submit"
                      disabled={resetForm.formState.isSubmitting}
                      className="mt-1.5 flex h-[47px] w-full cursor-pointer items-center justify-center rounded-full bg-gradient-to-b from-[#7B1E3E] to-[#521026] text-[15px] font-semibold text-[#FFF9F2] shadow-[0_10px_22px_-8px_rgba(82,16,38,0.65)] transition hover:from-[#872345] hover:to-[#5C132B] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {resetForm.formState.isSubmitting
                        ? "Updating Password..."
                        : "Verify OTP & Update Password"}
                    </button>
                    <p className="text-center text-xs text-[#5B2A3C]">
                      Need a fresh OTP?{" "}
                      <button
                        type="button"
                        onClick={() => switchMode("forgot")}
                        className="cursor-pointer font-semibold text-[#641B32] underline"
                      >
                        Request Reset OTP
                      </button>
                    </p>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>
      </Box>
    </Modal>
  );
}
