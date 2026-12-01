import { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { Alert, Button, TextField } from "@mui/material";
import { ShieldAlert, UserPlus } from "lucide-react";
import api from "../../services/api";
import { useAuthStore } from "../../store/useAuthStore";
import { partnerRegisterValidationSchema } from "../../validations/schemas";

export default function SuperAdminPartnerForm({ onCreated }) {
  const userRoles = useAuthStore((s) => s.user?.roles || []);
  const isSuperAdmin = userRoles.includes("super_admin");
  const [feedback, setFeedback] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: yupResolver(partnerRegisterValidationSchema),
    defaultValues: {
      full_name: "",
      email: "",
      phone: "",
      password: "",
      address: "",
      city: "",
      state: "",
      pincode: "",
      service_pincodes_csv: "400001, 400050",
      vehicle_type: "Electric Scooter",
      vehicle_number: "",
      doc_type: "Driving Licence",
      doc_number_masked: "",
    },
  });

  if (!isSuperAdmin) return null;

  const onSubmit = async (values) => {
    setFeedback("");
    setErrorMsg("");
    try {
      const pincodes = values.service_pincodes_csv
        .split(",")
        .map((s) => s.trim())
        .filter((s) => /^\d{6}$/.test(s));

      const res = await api.post("/delivery/partners/register", {
        ...values,
        service_pincodes: pincodes.length ? pincodes : [values.pincode],
      });
      const code = res.data?.data?.partner?.partner_code || "";
      setFeedback(
        `Delivery partner ${values.full_name} (${code}) created and activated.`,
      );
      reset();
      if (onCreated) onCreated();
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message || "Unable to create delivery partner.",
      );
    }
  };

  return (
    <div className="rounded-2xl border border-[#C39A52]/60 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#3D1023] px-3 py-0.5 text-[10px] font-bold uppercase tracking-widest text-[#C39A52]">
            <ShieldAlert className="h-3 w-3" /> Super Admin Exclusive
          </span>
          <h2 className="mt-2 flex items-center gap-2 text-base font-bold text-[#3D1023]">
            <UserPlus className="h-4 w-4 text-[#641B32]" /> Add Delivery Partner
          </h2>
          <p className="text-xs text-[#641B32]/80">
            Only Super Admin can create delivery partner credentials and verify fleet vehicles. Created partners can sign in via the standard Sign In modal.
          </p>
        </div>
      </div>

      {feedback && (
        <Alert severity="success" className="mt-4">
          {feedback}
        </Alert>
      )}
      {errorMsg && (
        <Alert severity="error" className="mt-4">
          {errorMsg}
        </Alert>
      )}

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3"
      >
        <Controller
          name="full_name"
          control={control}
          render={({ field }) => (
            <TextField
              {...field}
              size="small"
              label="Full Name"
              error={Boolean(errors.full_name)}
              helperText={errors.full_name?.message}
            />
          )}
        />
        <Controller
          name="email"
          control={control}
          render={({ field }) => (
            <TextField
              {...field}
              size="small"
              type="email"
              label="Email Address"
              error={Boolean(errors.email)}
              helperText={errors.email?.message}
            />
          )}
        />
        <Controller
          name="phone"
          control={control}
          render={({ field }) => (
            <TextField
              {...field}
              size="small"
              label="Phone Number"
              error={Boolean(errors.phone)}
              helperText={errors.phone?.message}
            />
          )}
        />
        <Controller
          name="password"
          control={control}
          render={({ field }) => (
            <TextField
              {...field}
              size="small"
              type="password"
              label="Initial Password (min 8 chars)"
              error={Boolean(errors.password)}
              helperText={errors.password?.message}
            />
          )}
        />
        <Controller
          name="address"
          control={control}
          render={({ field }) => (
            <TextField
              {...field}
              size="small"
              label="Address"
              className="lg:col-span-2"
              error={Boolean(errors.address)}
              helperText={errors.address?.message}
            />
          )}
        />
        <Controller
          name="city"
          control={control}
          render={({ field }) => (
            <TextField
              {...field}
              size="small"
              label="City"
              error={Boolean(errors.city)}
              helperText={errors.city?.message}
            />
          )}
        />
        <Controller
          name="state"
          control={control}
          render={({ field }) => (
            <TextField
              {...field}
              size="small"
              label="State"
              error={Boolean(errors.state)}
              helperText={errors.state?.message}
            />
          )}
        />
        <Controller
          name="pincode"
          control={control}
          render={({ field }) => (
            <TextField
              {...field}
              size="small"
              label="Home 6-Digit PIN"
              error={Boolean(errors.pincode)}
              helperText={errors.pincode?.message}
            />
          )}
        />
        <Controller
          name="service_pincodes_csv"
          control={control}
          render={({ field }) => (
            <TextField
              {...field}
              size="small"
              label="Service PINs (comma-separated)"
              error={Boolean(errors.service_pincodes_csv)}
              helperText={errors.service_pincodes_csv?.message}
            />
          )}
        />
        <Controller
          name="vehicle_type"
          control={control}
          render={({ field }) => (
            <TextField
              {...field}
              size="small"
              label="Vehicle Type"
              error={Boolean(errors.vehicle_type)}
              helperText={errors.vehicle_type?.message}
            />
          )}
        />
        <Controller
          name="vehicle_number"
          control={control}
          render={({ field }) => (
            <TextField
              {...field}
              size="small"
              label="Vehicle Registration #"
              error={Boolean(errors.vehicle_number)}
              helperText={errors.vehicle_number?.message}
            />
          )}
        />
        <Controller
          name="doc_type"
          control={control}
          render={({ field }) => (
            <TextField
              {...field}
              size="small"
              label="ID / Licence Type"
              error={Boolean(errors.doc_type)}
              helperText={errors.doc_type?.message}
            />
          )}
        />
        <Controller
          name="doc_number_masked"
          control={control}
          render={({ field }) => (
            <TextField
              {...field}
              size="small"
              label="Masked Document Ref"
              error={Boolean(errors.doc_number_masked)}
              helperText={errors.doc_number_masked?.message}
            />
          )}
        />
        <div className="sm:col-span-2 lg:col-span-3">
          <Button
            type="submit"
            variant="contained"
            color="primary"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Creating Partner..." : "Create & Activate Delivery Partner"}
          </Button>
        </div>
      </form>
    </div>
  );
}
