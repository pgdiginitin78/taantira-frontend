import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm, Controller } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import { Alert, Button, TextField } from "@mui/material";
import { ArrowLeft, KeyRound, MailCheck } from "lucide-react";
import { useAuthStore } from "../store/useAuthStore";

const forgotSchema = yup.object({
  email: yup
    .string()
    .trim()
    .lowercase()
    .email("Enter a valid email address")
    .required("Email is required"),
});

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const requestForgotPasswordOtp = useAuthStore((s) => s.requestForgotPasswordOtp);
  const [submittedEmail, setSubmittedEmail] = useState("");
  const [otpPreview, setOtpPreview] = useState("");
  const [err, setErr] = useState("");

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: yupResolver(forgotSchema),
    defaultValues: { email: "" },
  });

  const onSubmit = async (values) => {
    setErr("");
    try {
      const res = await requestForgotPasswordOtp(values.email);
      setSubmittedEmail(values.email);
      setOtpPreview(res?.devOtp || "");
    } catch (e) {
      setErr(e.response?.data?.message || "Unable to send password reset OTP.");
    }
  };

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-lg items-center justify-center px-4 py-12">
      <div className="w-full rounded-3xl border border-[#D9A0A9]/50 bg-white p-8 shadow-md">
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#641B32] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Sign In
        </Link>

        <div className="mt-4 flex items-center gap-2.5 text-[#641B32]">
          <KeyRound className="h-6 w-6 text-[#C39A52]" />
          <h1 className="font-serif text-2xl font-bold text-[#3D1023]">
            Forgot Password
          </h1>
        </div>

        <p className="mt-2 text-xs leading-relaxed text-[#641B32]/80">
          Enter the registered email for your Taantira Client, Staff, or Fleet Partner account to receive a 6-digit password reset OTP.
        </p>

        {err && <Alert severity="error" className="mt-4 text-xs">{err}</Alert>}

        {submittedEmail ? (
          <div className="mt-6 space-y-4">
            <Alert severity="success" icon={<MailCheck className="h-4 w-4" />}>
              A 6-digit password reset OTP has been sent to <strong>{submittedEmail}</strong>.
              {otpPreview ? ` Local preview OTP: ${otpPreview}` : ""}
            </Alert>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => navigate(`/reset-password?email=${encodeURIComponent(submittedEmail)}`)}
                className="cursor-pointer rounded-full bg-[#641B32] px-5 py-2 text-xs font-semibold text-[#FFF9F2]"
              >
                Verify OTP &amp; Reset Password
              </button>
              <Link
                to="/login"
                className="rounded-full border border-[#D9A0A9] px-5 py-2 text-xs font-semibold text-[#641B32]"
              >
                Return to Login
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
                  type="email"
                  label="Registered Email Address"
                  error={Boolean(errors.email)}
                  helperText={errors.email?.message}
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
              {isSubmitting ? "Sending Reset OTP..." : "Send Reset OTP"}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
