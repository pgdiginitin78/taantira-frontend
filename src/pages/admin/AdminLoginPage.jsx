import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm, Controller } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { Alert, Button, IconButton, InputAdornment, TextField } from "@mui/material";
import { Eye, EyeOff, Lock, ShieldCheck } from "lucide-react";
import { loginValidationSchema } from "../../validations/schemas";
import { useAuthStore } from "../../store/useAuthStore";

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const login = useAuthStore((s) => s.login);
  const [serverError, setServerError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: yupResolver(loginValidationSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = async (values) => {
    setServerError("");
    try {
      const user = await login(values);
      const staff = (user?.roles || []).some(
        (r) => r !== "customer" && r !== "delivery_partner",
      );
      if (!staff) {
        setServerError(
          "This account does not have Taantira staff/admin permissions.",
        );
        return;
      }
      navigate("/admin", { replace: true });
    } catch (err) {
      setServerError(
        err.response?.data?.message || "Invalid staff credentials.",
      );
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#3D1023] px-4 py-10 text-[#3D1023]">
      <div className="w-full max-w-md rounded-3xl border border-[#C39A52]/40 bg-[#FFF9F2] p-8 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#D9A0A9]/40 pb-4">
          <div>
            <p className="font-serif text-2xl font-bold tracking-[0.2em] text-[#641B32]">
              TAANTIRA
            </p>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-[#A83F5E]">
              Operations &amp; Staff Console
            </p>
          </div>
          <ShieldCheck className="h-7 w-7 text-[#C39A52]" />
        </div>

        <h1 className="mt-6 font-serif text-2xl font-bold text-[#3D1023]">
          Admin Sign In
        </h1>
        <p className="mt-1 text-xs text-[#641B32]/80">
          Authorized access for Super Admin, Catalogue, Orders, Inventory, Finance, Delivery &amp; Support staff.
        </p>

        {serverError && (
          <Alert severity="error" className="mt-4">
            {serverError}
          </Alert>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 flex flex-col gap-4">
          <Controller
            name="email"
            control={control}
            render={({ field }) => (
              <TextField
                {...field}
                label="Staff Email"
                type="email"
                fullWidth
                size="small"
                error={Boolean(errors.email)}
                helperText={errors.email?.message}
              />
            )}
          />
          <Controller
            name="password"
            control={control}
            render={({ field }) => (
              <TextField
                {...field}
                label="Password"
                type={showPassword ? "text" : "password"}
                fullWidth
                size="small"
                error={Boolean(errors.password)}
                helperText={errors.password?.message}
                slotProps={{
                  input: {
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          size="small"
                          onClick={() => setShowPassword((s) => !s)}
                          aria-label={showPassword ? "Hide password" : "Show password"}
                        >
                          {showPassword ? (
                            <EyeOff className="h-4 w-4 text-[#641B32]" />
                          ) : (
                            <Eye className="h-4 w-4 text-[#641B32]" />
                          )}
                        </IconButton>
                      </InputAdornment>
                    ),
                  },
                }}
              />
            )}
          />

          <Button
            type="submit"
            variant="contained"
            color="primary"
            fullWidth
            disabled={isSubmitting}
            startIcon={<Lock className="h-4 w-4" />}
          >
            {isSubmitting ? "Verifying..." : "Enter Admin Portal"}
          </Button>
        </form>

        <div className="mt-5 flex items-center justify-between border-t border-[#D9A0A9]/40 pt-4 text-xs">
          <Link to="/forgot-password" className="font-semibold text-[#A83F5E] hover:underline">
            Forgot password?
          </Link>
          <Link to="/" className="font-semibold text-[#641B32] hover:underline">
            Return to Storefront
          </Link>
        </div>
      </div>
    </div>
  );
}
