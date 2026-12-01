import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useForm, Controller, useWatch } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import { Alert, Button, TextField } from "@mui/material";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { useAuthStore } from "../store/useAuthStore";

const resetSchema = yup.object({
  email: yup.string().trim().lowercase().email("Enter a valid email").required("Email is required"),
  otp: yup.string().trim().matches(/^\d{6}$/, "6-digit OTP required").required("OTP is required"),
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

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const resetPasswordWithOtp = useAuthStore((s) => s.resetPasswordWithOtp);
  const [completed, setCompleted] = useState(false);
  const [err, setErr] = useState("");

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: yupResolver(resetSchema),
    defaultValues: {
      email: searchParams.get("email") || "",
      otp: searchParams.get("otp") || "",
      password: "",
      confirm_password: "",
    },
  });

  const watchedPwd = useWatch({ control, name: "password" }) || "";
  const strength =
    watchedPwd.length >= 12 && /[0-9]/.test(watchedPwd) && /[^A-Za-z0-9]/.test(watchedPwd)
      ? "Strong"
      : watchedPwd.length >= 8
      ? "Good"
      : "Minimum 8 characters with letters & numbers";

  const onSubmit = async (values) => {
    setErr("");
    try {
      await resetPasswordWithOtp({
        email: values.email,
        otp: values.otp,
        password: values.password,
      });
      setCompleted(true);
    } catch (e) {
      setErr(e.response?.data?.message || "Unable to verify OTP and update password.");
    }
  };

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-lg items-center justify-center px-4 py-12">
      <div className="w-full rounded-3xl border border-[#D9A0A9]/50 bg-white p-8 shadow-md">
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#641B32] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Return to Sign In
        </Link>

        <div className="mt-4 flex items-center gap-2 text-[#641B32]">
          <ShieldCheck className="h-6 w-6 text-[#C39A52]" />
          <h1 className="font-serif text-2xl font-bold text-[#3D1023]">
            Reset Password
          </h1>
        </div>

        {err && <Alert severity="error" className="mt-4 text-xs">{err}</Alert>}

        {completed ? (
          <div className="mt-6 space-y-4">
            <Alert severity="success">
              Your password has been updated. You can now sign in with your new password.
            </Alert>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/login"
                className="rounded-full bg-[#641B32] px-5 py-2 text-xs font-semibold text-[#FFF9F2]"
              >
                Go to Sign In
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
            <Controller
              name="email"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  fullWidth
                  size="small"
                  type="email"
                  label="Registered Email"
                  error={Boolean(errors.email)}
                  helperText={errors.email?.message}
                />
              )}
            />
            <Controller
              name="otp"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  fullWidth
                  size="small"
                  label="6-Digit OTP"
                  error={Boolean(errors.otp)}
                  helperText={errors.otp?.message}
                />
              )}
            />
            <Controller
              name="password"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  fullWidth
                  size="small"
                  type="password"
                  label="New Password"
                  error={Boolean(errors.password)}
                  helperText={errors.password?.message || `Strength: ${strength}`}
                />
              )}
            />
            <Controller
              name="confirm_password"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  fullWidth
                  size="small"
                  type="password"
                  label="Confirm New Password"
                  error={Boolean(errors.confirm_password)}
                  helperText={errors.confirm_password?.message}
                />
              )}
            />
            <Button
              type="submit"
              variant="contained"
              color="primary"
              fullWidth
              disabled={isSubmitting}
            >
              {isSubmitting ? "Updating Password..." : "Verify OTP & Update Password"}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
