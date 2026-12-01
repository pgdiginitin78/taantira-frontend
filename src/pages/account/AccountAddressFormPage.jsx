import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useForm, useWatch, Controller } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import {
  Alert,
  Button,
  Checkbox,
  FormControlLabel,
  TextField,
} from "@mui/material";
import { ArrowLeft, MapPin } from "lucide-react";
import api from "../../services/api";
import { addressValidationSchema } from "../../validations/schemas";

export default function AccountAddressFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditing = Boolean(id);
  const [errorMsg, setErrorMsg] = useState("");
  const [loadedId, setLoadedId] = useState(null);
  const [pinLookupStatus, setPinLookupStatus] = useState({
    loading: false,
    text: "",
    err: "",
  });
  const lastPinRef = useRef("");
  const loadingAddr = isEditing && String(loadedId) !== String(id);

  const {
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: yupResolver(addressValidationSchema),
    defaultValues: {
      label: "Home",
      recipient_name: "",
      phone: "",
      address_line1: "",
      address_line2: "",
      landmark: "",
      taluka: "",
      district: "",
      city: "",
      state: "",
      pincode: "",
      is_default: false,
    },
  });

  const watchedPincode = useWatch({ control, name: "pincode" }) || "";

  const lookupPincode = useCallback(
    async (rawPin) => {
      const pin = String(rawPin || "").trim();
      if (!/^\d{6}$/.test(pin)) return;
      lastPinRef.current = pin;
      setPinLookupStatus({
        loading: true,
        text: "Looking up PIN location...",
        err: "",
      });
      try {
        const res = await api.get(`/checkout/pincode/${pin}`);
        const d = res.data?.data;
        if (d?.state) {
          setValue("state", d.state, { shouldValidate: true, shouldDirty: true });
        }
        if (d?.city) {
          setValue("city", d.city, { shouldValidate: true, shouldDirty: true });
        }
        if (d?.district) {
          setValue("district", d.district, {
            shouldValidate: true,
            shouldDirty: true,
          });
        }
        if (d?.taluka) {
          setValue("taluka", d.taluka, {
            shouldValidate: true,
            shouldDirty: true,
          });
        }
        setPinLookupStatus({
          loading: false,
          text: d?.location_found
            ? `Auto-filled: ${[d.taluka, d.district, d.state].filter(Boolean).join(", ")}`
            : "PIN serviceable",
          err: "",
        });
      } catch (err) {
        setPinLookupStatus({
          loading: false,
          text: "",
          err: err.response?.data?.message || "Unable to verify PIN code",
        });
      }
    },
    [setValue],
  );

  useEffect(() => {
    const cleanPin = String(watchedPincode || "").trim();
    if (!/^\d{6}$/.test(cleanPin) || cleanPin === lastPinRef.current) {
      return undefined;
    }
    const timer = setTimeout(() => lookupPincode(cleanPin), 280);
    return () => clearTimeout(timer);
  }, [watchedPincode, lookupPincode]);

  useEffect(() => {
    if (!isEditing) return undefined;
    let active = true;
    api
      .get("/users/addresses")
      .then((res) => {
        if (!active) return;
        const found = (res.data?.data || []).find(
          (a) => String(a.id) === String(id),
        );
        if (!found) {
          setErrorMsg("Saved address not found.");
          return;
        }
        lastPinRef.current = found.pincode || "";
        reset({
          label: found.label || "Home",
          recipient_name: found.recipient_name || "",
          phone: found.phone || "",
          address_line1: found.address_line1 || "",
          address_line2: found.address_line2 || "",
          landmark: found.landmark || "",
          taluka: found.taluka || "",
          district: found.district || "",
          city: found.city || "",
          state: found.state || "",
          pincode: found.pincode || "",
          is_default: Boolean(found.is_default),
        });
      })
      .catch(() => {
        if (active) setErrorMsg("Unable to load address details.");
      })
      .finally(() => {
        if (active) setLoadedId(id);
      });
    return () => {
      active = false;
    };
  }, [id, isEditing, reset]);

  const onSubmit = async (values) => {
    setErrorMsg("");
    try {
      if (isEditing) {
        await api.put(`/users/addresses/${id}`, values);
      } else {
        await api.post("/users/addresses", values);
      }
      navigate("/account/addresses", { replace: true });
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Unable to save address.");
    }
  };

  return (
    <div className="space-y-5">
      <Link
        to="/account/addresses"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#641B32] hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Address Book
      </Link>

      <div className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-6 shadow-sm">
        <h1 className="flex items-center gap-2 font-serif text-2xl font-bold text-[#3D1023]">
          <MapPin className="h-5 w-5 text-[#641B32]" />
          {isEditing ? "Edit Delivery Address" : "Add New Delivery Address"}
        </h1>

        {errorMsg && (
          <Alert severity="error" className="mt-4">
            {errorMsg}
          </Alert>
        )}

        {loadingAddr ? (
          <p className="mt-6 text-xs text-[#641B32]/80">
            Loading address details...
          </p>
        ) : (
          <form
            onSubmit={handleSubmit(onSubmit)}
            className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2"
          >
            <Controller
              name="label"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  size="small"
                  label="Address Type (Home / Work / )"
                  error={Boolean(errors.label)}
                  helperText={errors.label?.message}
                />
              )}
            />
            <Controller
              name="recipient_name"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  size="small"
                  label="Recipient Full Name"
                  error={Boolean(errors.recipient_name)}
                  helperText={errors.recipient_name?.message}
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
                  label="Delivery Phone Number"
                  error={Boolean(errors.phone)}
                  helperText={errors.phone?.message}
                />
              )}
            />
            <Controller
              name="pincode"
              control={control}
              render={({ field }) => (
                <div className="flex flex-col gap-1">
                  <div className="flex gap-2">
                    <TextField
                      {...field}
                      size="small"
                      fullWidth
                      label="6-Digit PIN Code"
                      error={Boolean(errors.pincode || pinLookupStatus.err)}
                      helperText={
                        errors.pincode?.message ||
                        pinLookupStatus.err ||
                        pinLookupStatus.text
                      }
                    />
                    <Button
                      type="button"
                      variant="outlined"
                      size="small"
                      disabled={pinLookupStatus.loading}
                      onClick={() => lookupPincode(field.value)}
                      className="h-10 shrink-0"
                    >
                      Verify
                    </Button>
                  </div>
                </div>
              )}
            />
            <Controller
              name="address_line1"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  size="small"
                  label="Street / Building / Flat No."
                  className="sm:col-span-2"
                  error={Boolean(errors.address_line1)}
                  helperText={errors.address_line1?.message}
                />
              )}
            />
            <Controller
              name="address_line2"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  size="small"
                  label="Apartment / Colony / Area (Optional)"
                />
              )}
            />
            <Controller
              name="landmark"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  size="small"
                  label="Nearby Landmark (Optional)"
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
              name="taluka"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  size="small"
                  label="Taluka / Block (Optional)"
                />
              )}
            />
            <Controller
              name="district"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  size="small"
                  label="District (Optional)"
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
            <div className="sm:col-span-2">
              <Controller
                name="is_default"
                control={control}
                render={({ field }) => (
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={Boolean(field.value)}
                        onChange={(e) => field.onChange(e.target.checked)}
                        size="small"
                      />
                    }
                    label={
                      <span className="text-xs">
                        Set as default delivery address
                      </span>
                    }
                  />
                )}
              />
            </div>
            <div className="flex flex-wrap gap-3 sm:col-span-2">
              <Button
                type="submit"
                variant="contained"
                color="primary"
                disabled={isSubmitting}
              >
                {isSubmitting ? "Saving..." : "Save Address"}
              </Button>
              <Link
                to="/account/addresses"
                className="inline-flex items-center rounded-lg border border-[#D9A0A9] px-4 py-2 text-xs font-semibold text-[#641B32]"
              >
                Cancel
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
