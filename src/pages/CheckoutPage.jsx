import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useForm, useWatch, Controller } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { Alert } from "@mui/material";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  Copy,
  CreditCard,
  FileText,
  Lock,
  Mail,
  MapPin,
  Package,
  Phone,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Tag,
  Truck,
  User,
  Wallet,
} from "lucide-react";
import api from "../services/api";
import { useAuthStore } from "../store/useAuthStore";
import { useCartStore } from "../store/useCartStore";
import { checkoutValidationSchema } from "../validations/schemas";
import { formatINR } from "../utils/formatters";
import { getPreferredVariantImage } from "../utils/galleryAngles";
import { ADDON_FEES, getMeasurementEntries, getSelectedAddonList } from "../utils/addons";
import { downloadOrderInvoice } from "../utils/invoiceDownload";

const CHECKOUT_STEPS = [
  { id: 0, label: "Contact", title: "Contact Details", icon: User },
  { id: 1, label: "Address", title: "Delivery Destination", icon: MapPin },
  { id: 2, label: "Service", title: "PIN Serviceability Check", icon: Compass },
  { id: 3, label: "Delivery", title: "Curated Dispatch Tier", icon: Truck },
  { id: 4, label: "Payment", title: "Payment Authorization", icon: Wallet },
  { id: 5, label: "Review", title: "Final Order Review", icon: ClipboardCheck },
  { id: 6, label: "Receipt", title: "Order Confirmation", icon: Award },
];

const DELIVERY_OPTIONS = [
  {
    value: "own_partner",
    title: "Taantira White-Glove Partner",
    badge: "Recommended",
    eta: "Priority Handloom Courier",
    description:
      "Dedicated boutique partner delivery with real-time GPS route tracking on OpenFreeMap and secure 6-digit OTP parcel handover.",
    icon: Compass,
  },
  {
    value: "third_party_courier",
    title: "Insured National Air Courier",
    badge: "Pan-India",
    eta: "3–5 Business Days",
    description:
      "Tamper-sealed archival packaging dispatched via insured express air courier with airway bill milestone notifications.",
    icon: Package,
  },
];

const PAYMENT_OPTIONS = [
  {
    value: "manual_upi",
    title: "Direct UPI Transfer",
    badge: "Zero Convenience Fee",
    subtitle: "GPay · PhonePe · Paytm · BHIM",
    description:
      "Transfer directly to the Taantira  VPA and submit your 12-digit UTR reference now or from My Orders.",
    icon: Wallet,
  },
  {
    value: "cod",
    title: "Cash on Delivery (COD)",
    badge: "Pay at Doorstep",
    subtitle: "Cash or Doorstep UPI",
    description:
      "Settle your balance directly when inspecting your parcel and sharing your verification OTP upon arrival.",
    icon: CreditCard,
  },
];

function EditorialInput({
  label,
  icon: Icon,
  error,
  rightElement,
  optional = false,
  ...inputProps
}) {
  return (
    <div className="flex flex-col">
      <div className="mb-1.5 flex items-center justify-between px-1">
        <label className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#641B32]/85">
          {label}
        </label>
        {optional && (
          <span className="text-[10.5px] text-[#7B616A]">Optional</span>
        )}
      </div>
      <div
        className={`flex h-12 items-center gap-2.5 rounded-2xl border bg-[#FFFDF9] px-3.5 shadow-[inset_0_1px_2px_rgba(61,16,35,0.03)] transition focus-within:bg-white focus-within:ring-2 ${
          error
            ? "border-[#B3261E] focus-within:border-[#B3261E] focus-within:ring-[#B3261E]/15"
            : "border-[#E3D6CB] focus-within:border-[#641B32] focus-within:ring-[#641B32]/12"
        }`}
      >
        {Icon && (
          <Icon
            className="h-4 w-4 shrink-0 text-[#8D6C76]"
            strokeWidth={1.65}
          />
        )}
        <input
          {...inputProps}
          className="h-full w-full min-w-0 bg-transparent text-[13.5px] font-medium text-[#3D1023] placeholder:font-normal placeholder:text-[#967E85] focus:outline-none"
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

export default function CheckoutPage({ initialStep = 0 }) {
  const user = useAuthStore((s) => s.user);
  const {
    items,
    summary,
    fetchCart,
    applyCoupon,
    removeCoupon,
    updateItemOptions,
    clearLocalCart,
  } = useCartStore();
  const [activeStep, setActiveStep] = useState(
    Math.min(5, Math.max(0, Number(initialStep) || 0)),
  );
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [pincodeResult, setPincodeResult] = useState(null);
  const [pincodeErr, setPincodeErr] = useState("");
  const [checkingPin, setCheckingPin] = useState(false);
  const lastVerifiedPinRef = useRef("");
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [availableCoupons, setAvailableCoupons] = useState([]);
  const [couponCodeInput, setCouponCodeInput] = useState("");
  const [couponMsg, setCouponMsg] = useState("");
  const [couponErr, setCouponErr] = useState("");
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  const [expandedAddonItemId, setExpandedAddonItemId] = useState(null);
  const [checkoutConfig, setCheckoutConfig] = useState({
    upi_vpa: "taantira.@upi",
    upi_payee_name: "Taantira",
  });
  const [orderConfirmation, setOrderConfirmation] = useState(null);
  const [submitErr, setSubmitErr] = useState("");

  const {
    control,
    handleSubmit,
    setValue,
    trigger,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: yupResolver(checkoutValidationSchema),
    defaultValues: {
      customer_name: user?.full_name || "",
      customer_email: user?.email || "",
      customer_phone: user?.phone || "",
      recipient_name: user?.full_name || "",
      phone: user?.phone || "",
      address_line1: "",
      address_line2: "",
      landmark: "",
      taluka: "",
      district: "",
      city: "",
      state: "",
      pincode: "",
      delivery_mode: "own_partner",
      payment_method: "manual_upi",
      upi_utr: "",
      notes: "",
    },
  });

  const watchedValues = useWatch({ control });
  const watchedPincode = watchedValues.pincode || "";
  const watchedPaymentMethod = watchedValues.payment_method || "manual_upi";
  const watchedDeliveryMode = watchedValues.delivery_mode || "own_partner";

  const applySavedAddress = useCallback(
    (addr) => {
      setValue("recipient_name", addr.recipient_name, { shouldValidate: true });
      setValue("phone", addr.phone, { shouldValidate: true });
      setValue("address_line1", addr.address_line1, { shouldValidate: true });
      setValue("address_line2", addr.address_line2 || "");
      setValue("landmark", addr.landmark || "");
      setValue("taluka", addr.taluka || "");
      setValue("district", addr.district || "");
      setValue("city", addr.city, { shouldValidate: true });
      setValue("state", addr.state, { shouldValidate: true });
      setValue("pincode", addr.pincode, { shouldValidate: true });
    },
    [setValue],
  );

  const checkPincode = useCallback(
    async (pinOverride = null) => {
      const targetPin = String(
        typeof pinOverride === "string" ? pinOverride : watchedPincode || "",
      ).trim();
      setPincodeErr("");
      if (!/^\d{6}$/.test(targetPin)) {
        if (typeof pinOverride !== "string") {
          await trigger("pincode");
        }
        return false;
      }
      setCheckingPin(true);
      try {
        const res = await api.get(`/checkout/pincode/${targetPin}`);
        const data = res.data?.data;
        setPincodeResult(data);
        lastVerifiedPinRef.current = targetPin;

        if (data?.state) {
          setValue("state", data.state, {
            shouldValidate: true,
            shouldDirty: true,
          });
        }
        if (data?.city) {
          setValue("city", data.city, {
            shouldValidate: true,
            shouldDirty: true,
          });
        }
        if (data?.district) {
          setValue("district", data.district, {
            shouldValidate: true,
            shouldDirty: true,
          });
        }
        if (data?.taluka) {
          setValue("taluka", data.taluka, {
            shouldValidate: true,
            shouldDirty: true,
          });
        }

        fetchCart(targetPin);
        return true;
      } catch (err) {
        setPincodeResult(null);
        setPincodeErr(err.response?.data?.message || "Unable to verify PIN code");
        return false;
      } finally {
        setCheckingPin(false);
      }
    },
    [watchedPincode, trigger, setValue, fetchCart],
  );

  useEffect(() => {
    fetchCart();
    api
      .get("/checkout/config")
      .then((res) => setCheckoutConfig(res.data?.data || {}))
      .catch(() => {});
    api
      .get("/coupons/active")
      .then((res) => setAvailableCoupons(res.data?.data || []))
      .catch(() => {});
    api
      .get("/users/addresses")
      .then((res) => {
        const list = res.data?.data || [];
        setSavedAddresses(list);
        const def = list.find((a) => a.is_default) || list[0];
        if (def) applySavedAddress(def);
      })
      .catch(() => {});
  }, [fetchCart, applySavedAddress]);

  const handleApplyCoupon = async (overrideCode) => {
    const code = String(overrideCode ?? couponCodeInput)
      .trim()
      .toUpperCase();
    if (!code) {
      setCouponErr("Please enter a privilege coupon code.");
      return;
    }
    setCouponErr("");
    setCouponMsg("");
    setApplyingCoupon(true);
    try {
      const res = await applyCoupon(code);
      const latest = useCartStore.getState();
      const appliedCode = latest.summary?.coupon?.code;
      if (res?.success === false || (!appliedCode && latest.error)) {
        setCouponErr(
          res?.message || latest.error || "Unable to apply coupon code.",
        );
      } else if (appliedCode) {
        setCouponCodeInput("");
        setCouponMsg(`Privilege code ${appliedCode} applied.`);
      } else {
        setCouponErr("Coupon could not be applied to your current bag.");
      }
    } catch (err) {
      setCouponErr(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to apply coupon code.",
      );
    } finally {
      setApplyingCoupon(false);
    }
  };

  const handleRemoveCoupon = async () => {
    setCouponErr("");
    setCouponMsg("");
    setApplyingCoupon(true);
    try {
      await removeCoupon();
      setCouponMsg("Privilege coupon removed.");
    } catch (err) {
      setCouponErr(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to remove coupon code.",
      );
    } finally {
      setApplyingCoupon(false);
    }
  };

  const handleUpdateAddonOptions = async (itemId, nextOptions) => {
    try {
      await updateItemOptions(itemId, nextOptions);
    } catch {
      return;
    }
  };

  useEffect(() => {
    const cleanPin = String(watchedPincode || "").trim();
    if (!/^\d{6}$/.test(cleanPin) || cleanPin === lastVerifiedPinRef.current) {
      return undefined;
    }
    const timer = setTimeout(() => {
      checkPincode(cleanPin);
    }, 280);
    return () => clearTimeout(timer);
  }, [watchedPincode, checkPincode]);

  const handleCopyUpi = async () => {
    if (!checkoutConfig?.upi_vpa) return;
    try {
      await navigator.clipboard.writeText(checkoutConfig.upi_vpa);
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 2200);
    } catch {
      return;
    }
  };

  const handleNext = async () => {
    if (activeStep === 0) {
      const ok = await trigger([
        "customer_name",
        "customer_email",
        "customer_phone",
      ]);
      if (!ok) return;
    } else if (activeStep === 1) {
      const ok = await trigger([
        "recipient_name",
        "phone",
        "address_line1",
        "city",
        "state",
        "pincode",
      ]);
      if (!ok) return;
    } else if (activeStep === 2) {
      const ok = await checkPincode();
      if (!ok) return;
    } else if (activeStep === 3) {
      const ok = await trigger("delivery_mode");
      if (!ok) return;
    } else if (activeStep === 4) {
      const ok = await trigger("payment_method");
      if (!ok) return;
    }
    setActiveStep((s) => Math.min(5, s + 1));
  };

  const handleStepClick = (stepIdx) => {
    if (activeStep === 6) return;
    if (stepIdx < activeStep) {
      setActiveStep(stepIdx);
    }
  };

  const onPlaceOrder = async (values) => {
    setSubmitErr("");
    try {
      const payload = {
        customer_name: values.customer_name,
        customer_email: values.customer_email,
        customer_phone: values.customer_phone,
        shipping_address: {
          recipient_name: values.recipient_name,
          phone: values.phone,
          address_line1: values.address_line1,
          address_line2: values.address_line2 || null,
          landmark: values.landmark || null,
          taluka: values.taluka || null,
          district: values.district || null,
          city: values.city,
          state: values.state,
          pincode: values.pincode,
          country: "India",
        },
        delivery_mode: values.delivery_mode,
        payment_method: values.payment_method,
        upi_utr:
          values.payment_method === "manual_upi"
            ? values.upi_utr || null
            : null,
        coupon_code: summary.coupon?.code || null,
        notes: values.notes || null,
      };
      const res = await api.post("/checkout", payload);
      setOrderConfirmation(res.data.data);
      clearLocalCart();
      setActiveStep(6);
    } catch (err) {
      setSubmitErr(err.response?.data?.message || "Unable to place order.");
    }
  };

  if (items.length === 0 && activeStep < 6) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="rounded-3xl border border-[#C39A52]/40 bg-[#FCF7F1] p-10 text-center shadow-sm"
        >
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#C39A52]/40 bg-white text-[#641B32]">
            <ShoppingBag className="h-6 w-6" />
          </div>
          <h1 className="mt-4 font-['Playfair_Display',Georgia,serif] text-3xl font-medium text-[#3D1023]">
            Your Bag is Empty
          </h1>
          <p className="mt-2 text-sm text-[#641B32]/80">
            Select a handloom saree or heritage jewellery piece to begin
            checkout.
          </p>
          <Link
            to="/collections/all"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-gradient-to-b from-[#7B1E3E] to-[#521026] px-7 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#FFF9F2] shadow-md transition hover:from-[#872345] hover:to-[#5C132B]"
          >
            Browse Collections <ArrowRight className="h-4 w-4" />
          </Link>
        </motion.div>
      </div>
    );
  }

  const currentMeta = CHECKOUT_STEPS[activeStep] || CHECKOUT_STEPS[0];
  const CurrentStepIcon = currentMeta.icon;
  const ribbonFillPercent =
    CHECKOUT_STEPS.length > 1
      ? Math.round((activeStep / (CHECKOUT_STEPS.length - 1)) * 100)
      : 100;

  return (
    <div className="mx-auto max-w-[1320px] px-4 py-8 sm:px-6 lg:py-10">
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="flex flex-wrap items-end justify-between gap-4 border-b border-[#C39A52]/30 pb-6"
      >
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-[#C39A52]/50 bg-[#FCF7F1] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#8E6528]">
            <Sparkles className="h-3 w-3 text-[#C39A52]" />
            Taantira Private
          </div>
          <h1 className="mt-2.5 font-['Playfair_Display',Georgia,serif] text-3xl font-medium tracking-tight text-[#3D1023] sm:text-4xl">
            Curated Checkout
          </h1>
          <p className="mt-1.5 inline-flex items-center gap-2 text-xs text-[#6F545E] sm:text-sm">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#641B32]/10 text-[#641B32]">
              <CurrentStepIcon className="h-3.5 w-3.5" />
            </span>
            <span className="font-medium text-[#641B32]">
              {currentMeta.title}
            </span>
          </p>
        </div>

 
      </motion.div>

      <nav
        aria-label="Checkout stages"
        className="relative mt-6 overflow-hidden rounded-[26px] border border-[#E5D7CB] bg-gradient-to-b from-[#FFFDF9] via-[#FCF7F1] to-[#F7ECE1]/65 px-3 py-4 shadow-[0_14px_38px_-22px_rgba(61,16,35,0.28)] sm:px-6 sm:py-5"
      >
        <div className="relative flex items-start gap-2 overflow-x-auto pb-1 pt-2 md:grid md:grid-cols-7 md:gap-0 md:overflow-visible md:pb-0 md:pt-1.5">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-[7%] right-[7%] top-[29px] hidden h-[2.5px] overflow-hidden rounded-full bg-[#E8D9CB] md:block"
          >
            <motion.div
              initial={false}
              animate={{ width: `${ribbonFillPercent}%` }}
              transition={{ type: "spring", stiffness: 240, damping: 28 }}
              className="h-full rounded-full bg-gradient-to-r from-[#C39A52] via-[#8A2343] to-[#641B32]"
            />
          </div>

          {CHECKOUT_STEPS.map((step, idx) => {
            const StepIcon = step.icon;
            const isCompleted = idx < activeStep || activeStep === 6;
            const isActive = idx === activeStep;
            const isClickable = idx < activeStep && activeStep < 6;

            return (
              <motion.button
                key={step.id}
                type="button"
                disabled={!isClickable}
                onClick={() => handleStepClick(idx)}
                whileHover={isClickable ? { y: -2 } : undefined}
                whileTap={isClickable ? { scale: 0.97 } : undefined}
                aria-current={isActive ? "step" : undefined}
                className={`group relative z-10 flex min-w-[78px] shrink-0 flex-col items-center gap-2 px-1 text-center transition focus:outline-none md:min-w-0 ${
                  isClickable ? "cursor-pointer" : "cursor-default"
                }`}
              >
                <div className="relative flex h-12 w-12 items-center justify-center">
                  {isActive && (
                    <motion.span
                      layoutId="checkoutStepActiveHalo"
                      transition={{ type: "spring", stiffness: 360, damping: 28 }}
                      className="pointer-events-none absolute -inset-1 rounded-[18px] bg-gradient-to-br from-[#C39A52]/35 via-[#641B32]/15 to-[#C39A52]/35 blur-[1px]"
                    />
                  )}
                  <motion.div
                    initial={false}
                    animate={{
                      scale: isActive ? 1.08 : 1,
                    }}
                    transition={{ type: "spring", stiffness: 380, damping: 26 }}
                    className={`relative flex h-12 w-12 items-center justify-center rounded-2xl border transition-all duration-200 ${
                      isActive
                        ? "border-[#C39A52] bg-gradient-to-br from-[#7E1F40] via-[#641B32] to-[#3B0D1D] text-[#FFF9F2] shadow-[0_12px_24px_-8px_rgba(100,27,50,0.7)] ring-4 ring-[#C39A52]/20"
                        : isCompleted
                          ? "border-[#C39A52] bg-white text-[#641B32] shadow-sm group-hover:border-[#641B32] group-hover:bg-[#FFF9F2]"
                          : "border-[#E3D5C8] bg-[#FFFDF9]/90 text-[#9B8189]"
                    }`}
                  >
                    <StepIcon
                      className="h-5 w-5"
                      strokeWidth={isActive ? 2.1 : 1.75}
                    />

                    {isCompleted && !isActive && (
                      <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-emerald-600 text-white shadow-xs">
                        <Check className="h-2.5 w-2.5" strokeWidth={3} />
                      </span>
                    )}
                  </motion.div>
                </div>

                <div className="relative flex flex-col items-center pb-1.5">
                  <span
                    className={`text-[11.5px] tracking-wide transition-colors ${
                      isActive
                        ? "font-bold text-[#3D1023]"
                        : isCompleted
                          ? "font-semibold text-[#641B32]"
                          : "font-medium text-[#8C737B]"
                    }`}
                  >
                    {step.label}
                  </span>
                  {isActive && (
                    <motion.span
                      layoutId="checkoutStepActiveUnderline"
                      transition={{ type: "spring", stiffness: 400, damping: 30 }}
                      className="mt-1 h-[2.5px] w-7 rounded-full bg-gradient-to-r from-[#C39A52] via-[#641B32] to-[#C39A52]"
                    />
                  )}
                </div>
              </motion.button>
            );
          })}
        </div>
      </nav>

      <div className="mt-6 grid grid-cols-1 gap-7 lg:grid-cols-12">
        <div
          className={
            activeStep === 6 ? "lg:col-span-12" : "lg:col-span-7 xl:col-span-8"
          }
        >
          <div className="overflow-hidden rounded-[26px] border border-[#E5D7CB] bg-white p-6 shadow-[0_14px_40px_-20px_rgba(61,16,35,0.22)] sm:p-8">
            <form
              onSubmit={handleSubmit(onPlaceOrder)}
              className="flex flex-col gap-6"
            >
              <AnimatePresence mode="wait">
                {activeStep === 0 && (
                  <motion.div
                    key="checkout-step-0"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.24, ease: "easeOut" }}
                    className="space-y-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F3EAE2] pb-4">
                      <div>
                        <h2 className="mt-1 font-['Playfair_Display',Georgia,serif] text-2xl font-medium text-[#3D1023]">
                          Who is this weave being curated for?
                        </h2>
                      </div>
                      <span className="rounded-full bg-[#FCF7F1] px-3 py-1 text-[11px] font-medium text-[#641B32]">
                        Invoice &amp; Dispatch Updates
                      </span>
                    </div>

                    <div className="rounded-2xl border border-[#F0E5DB] bg-[#FCF7F1]/55 p-4 sm:p-5">
                      <div className="grid grid-cols-1 gap-4">
                        <Controller
                          name="customer_name"
                          control={control}
                          render={({ field }) => (
                            <EditorialInput
                              {...field}
                              label="Full Name"
                              icon={User}
                              placeholder="Enter your full name"
                              error={errors.customer_name?.message}
                            />
                          )}
                        />
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <Controller
                            name="customer_email"
                            control={control}
                            render={({ field }) => (
                              <EditorialInput
                                {...field}
                                label="Email Address"
                                icon={Mail}
                                type="email"
                                placeholder="name@example.com"
                                error={errors.customer_email?.message}
                              />
                            )}
                          />
                          <Controller
                            name="customer_phone"
                            control={control}
                            render={({ field }) => (
                              <EditorialInput
                                {...field}
                                label="Mobile Number"
                                icon={Phone}
                                placeholder="10-digit mobile number"
                                error={errors.customer_phone?.message}
                              />
                            )}
                          />
                        </div>
                      </div>
                      <p className="mt-3 flex items-center gap-1.5 text-[11.5px] text-[#7B616A]">
                        <ShieldCheck className="h-3.5 w-3.5 text-[#C39A52]" />
                        Order receipts, dispatch milestones, and handover OTP
                        are sent exclusively to these coordinates.
                      </p>
                    </div>
                  </motion.div>
                )}

                {activeStep === 1 && (
                  <motion.div
                    key="checkout-step-1"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.24, ease: "easeOut" }}
                    className="space-y-5"
                  >
                    <div className="border-b border-[#F3EAE2] pb-4">
                      <h2 className="mt-1 flex items-center gap-2 font-['Playfair_Display',Georgia,serif] text-2xl font-medium text-[#3D1023]">
                        Where should we dispatch your parcel?
                      </h2>
                    </div>

                    {savedAddresses.length > 0 && (
                      <div>
                        <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#641B32]/80">
                          Saved Addresses
                        </p>
                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                          {savedAddresses.map((addr) => {
                            const isSelected =
                              watchedValues.address_line1 ===
                                addr.address_line1 &&
                              watchedValues.pincode === addr.pincode;
                            return (
                              <motion.button
                                key={addr.id}
                                type="button"
                                whileHover={{ y: -2 }}
                                whileTap={{ scale: 0.99 }}
                                onClick={() => applySavedAddress(addr)}
                                className={`flex cursor-pointer items-start justify-between gap-2 rounded-2xl border p-3.5 text-left transition ${
                                  isSelected
                                    ? "border-[#641B32] bg-[#FCF7F1] shadow-xs"
                                    : "border-[#E5D7CB] bg-[#FFFDF9] hover:border-[#C39A52]"
                                }`}
                              >
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2">
                                    <span className="rounded-full bg-[#641B32]/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#641B32]">
                                      {addr.label}
                                    </span>
                                    <span className="text-xs font-semibold text-[#3D1023]">
                                      {addr.pincode}
                                    </span>
                                  </div>
                                  <p className="mt-1.5 truncate text-xs font-medium text-[#3D1023]">
                                    {addr.address_line1}
                                  </p>
                                  <p className="text-[11px] text-[#7B616A]">
                                    {addr.city}, {addr.state}
                                  </p>
                                </div>
                                {isSelected && (
                                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#641B32]" />
                                )}
                              </motion.button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 gap-4 rounded-2xl border border-[#F0E5DB] bg-[#FCF7F1]/45 p-4 sm:p-5">
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <Controller
                          name="recipient_name"
                          control={control}
                          render={({ field }) => (
                            <EditorialInput
                              {...field}
                              label="Recipient Name"
                              icon={User}
                              placeholder="Person receiving parcel"
                              error={errors.recipient_name?.message}
                            />
                          )}
                        />
                        <Controller
                          name="phone"
                          control={control}
                          render={({ field }) => (
                            <EditorialInput
                              {...field}
                              label="Recipient Phone"
                              icon={Phone}
                              placeholder="Contact mobile at doorstep"
                              error={errors.phone?.message}
                            />
                          )}
                        />
                      </div>

                      <Controller
                        name="address_line1"
                        control={control}
                        render={({ field }) => (
                          <EditorialInput
                            {...field}
                            label="Street Address"
                            icon={MapPin}
                            placeholder="House / Flat No., Building, Street"
                            error={errors.address_line1?.message}
                          />
                        )}
                      />

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <Controller
                          name="address_line2"
                          control={control}
                          render={({ field }) => (
                            <EditorialInput
                              {...field}
                              label="Apartment / Locality"
                              optional
                              placeholder="Society / Area"
                            />
                          )}
                        />
                        <Controller
                          name="landmark"
                          control={control}
                          render={({ field }) => (
                            <EditorialInput
                              {...field}
                              label="Landmark"
                              optional
                              placeholder="Near temple, square, etc."
                            />
                          )}
                        />
                      </div>

                      <div className="rounded-2xl border border-[#E5D7CB] bg-white p-4">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                          <div className="flex-1">
                            <Controller
                              name="pincode"
                              control={control}
                              render={({ field }) => (
                                <EditorialInput
                                  {...field}
                                  label="6-Digit PIN Code (Auto-fills Location)"
                                  icon={MapPin}
                                  inputMode="numeric"
                                  maxLength={6}
                                  autoComplete="postal-code"
                                  placeholder="e.g. 411041"
                                  error={errors.pincode?.message || pincodeErr}
                                  rightElement={
                                    <button
                                      type="button"
                                      onClick={() => checkPincode(field.value)}
                                      disabled={checkingPin}
                                      className="shrink-0 cursor-pointer rounded-full bg-[#F5E7E8] px-3 py-1 text-[11px] font-semibold text-[#641B32] transition hover:bg-[#EAD4D6] disabled:opacity-60"
                                    >
                                      {checkingPin
                                        ? "Looking up..."
                                        : "Verify PIN"}
                                    </button>
                                  }
                                />
                              )}
                            />
                          </div>
                        </div>

                        {pincodeResult?.location_found &&
                          pincodeResult.pincode === watchedPincode && (
                            <div className="mt-3 space-y-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-[11.5px] text-emerald-900">
                              <p className="font-medium">
                                Auto-filled from PIN{" "}
                                <strong>{pincodeResult.pincode}</strong>:{" "}
                                {pincodeResult.taluka
                                  ? `${pincodeResult.taluka} Taluka, `
                                  : ""}
                                {pincodeResult.district
                                  ? `${pincodeResult.district} District, `
                                  : ""}
                                {pincodeResult.state}
                              </p>
                              {Array.isArray(pincodeResult.post_offices) &&
                                pincodeResult.post_offices.length > 0 && (
                                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                                    <span className="text-[10.5px] font-semibold uppercase tracking-wider text-emerald-800">
                                      Area:
                                    </span>
                                    {pincodeResult.post_offices
                                      .slice(0, 6)
                                      .map((po) => (
                                        <button
                                          key={po}
                                          type="button"
                                          onClick={() =>
                                            setValue("address_line2", po, {
                                              shouldDirty: true,
                                            })
                                          }
                                          className="cursor-pointer rounded-full border border-emerald-300 bg-white px-2.5 py-0.5 text-[10.5px] font-medium text-emerald-800 transition hover:bg-emerald-100"
                                        >
                                          {po}
                                        </button>
                                      ))}
                                  </div>
                                )}
                            </div>
                          )}
                      </div>

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <Controller
                          name="city"
                          control={control}
                          render={({ field }) => (
                            <EditorialInput
                              {...field}
                              label="City / Town"
                              autoComplete="address-level2"
                              placeholder="Pune"
                              error={errors.city?.message}
                            />
                          )}
                        />
                        <Controller
                          name="taluka"
                          control={control}
                          render={({ field }) => (
                            <EditorialInput
                              {...field}
                              label="Taluka / Block"
                              optional
                              placeholder="Haveli"
                              error={errors.taluka?.message}
                            />
                          )}
                        />
                        <Controller
                          name="district"
                          control={control}
                          render={({ field }) => (
                            <EditorialInput
                              {...field}
                              label="District"
                              optional
                              placeholder="Pune"
                              error={errors.district?.message}
                            />
                          )}
                        />
                        <Controller
                          name="state"
                          control={control}
                          render={({ field }) => (
                            <EditorialInput
                              {...field}
                              label="State"
                              autoComplete="address-level1"
                              placeholder="Maharashtra"
                              error={errors.state?.message}
                            />
                          )}
                        />
                      </div>
                    </div>
                  </motion.div>
                )}

                {activeStep === 2 && (
                  <motion.div
                    key="checkout-step-2"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.24, ease: "easeOut" }}
                    className="space-y-5"
                  >
                    <div className="border-b border-[#F3EAE2] pb-4">
                      <h2 className="mt-1 font-['Playfair_Display',Georgia,serif] text-2xl font-medium text-[#3D1023]">
                        Confirm Delivery Serviceability
                      </h2>
                      <p className="mt-1 text-xs text-[#6F545E]">
                        We check partner coverage, shipping fee eligibility, and
                        Cash-on-Delivery support for your PIN code.
                      </p>
                    </div>

                    <div className="rounded-2xl border border-[#F0E5DB] bg-[#FCF7F1]/60 p-5">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                        <div className="flex-1">
                          <Controller
                            name="pincode"
                            control={control}
                            render={({ field }) => (
                              <EditorialInput
                                {...field}
                                label="Delivery PIN Code"
                                icon={MapPin}
                                placeholder="Enter 6-digit PIN"
                                error={errors.pincode?.message}
                              />
                            )}
                          />
                        </div>
                        <motion.button
                          type="button"
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => checkPincode(watchedPincode)}
                          disabled={checkingPin}
                          className="flex h-12 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-2xl border border-[#641B32] bg-white px-6 text-xs font-semibold uppercase tracking-[0.12em] text-[#641B32] shadow-xs transition hover:bg-[#641B32] hover:text-[#FFF9F2] disabled:opacity-60"
                        >
                          {checkingPin ? "Verifying..." : "Verify PIN Code"}
                        </motion.button>
                      </div>

                      {pincodeErr && (
                        <Alert
                          severity="error"
                          className="mt-4 rounded-xl text-xs"
                        >
                          {pincodeErr}
                        </Alert>
                      )}

                      {pincodeResult && (
                        <motion.div
                          initial={{ opacity: 0, scale: 0.97 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ duration: 0.25 }}
                          className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
                        >
                          <div className="rounded-2xl border border-emerald-200 bg-white p-3.5 shadow-xs">
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700">
                              Verified Location
                            </p>
                            <p className="mt-1 text-xs font-bold text-[#3D1023]">
                              {[
                                pincodeResult.taluka,
                                pincodeResult.city,
                                pincodeResult.district &&
                                pincodeResult.district !== pincodeResult.city
                                  ? pincodeResult.district
                                  : "",
                                pincodeResult.state,
                              ]
                                .filter(Boolean)
                                .join(", ") || pincodeResult.pincode}
                            </p>
                          </div>
                          <div className="rounded-2xl border border-emerald-200 bg-white p-3.5 shadow-xs">
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700">
                              Verified Zone
                            </p>
                            <p className="mt-1 text-xs font-bold text-[#3D1023]">
                              {pincodeResult.pincode} &middot;{" "}
                              {pincodeResult.zone_name}
                            </p>
                          </div>
                          <div className="rounded-2xl border border-[#C39A52]/40 bg-white p-3.5 shadow-xs">
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8E6528]">
                              Courier Mode
                            </p>
                            <p className="mt-1 text-xs font-semibold text-[#3D1023]">
                              {pincodeResult.own_partner_available
                                ? "Taantira Live GPS Partner"
                                : "Insured Express Courier"}
                            </p>
                          </div>
                          <div className="rounded-2xl border border-[#E5D7CB] bg-white p-3.5 shadow-xs">
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#641B32]">
                              Doorstep Payment
                            </p>
                            <p className="mt-1 text-xs font-semibold text-[#3D1023]">
                              {pincodeResult.cod_available
                                ? "UPI + COD Available"
                                : "Prepaid UPI Only"}
                            </p>
                          </div>
                        </motion.div>
                      )}
                    </div>
                  </motion.div>
                )}

                {activeStep === 3 && (
                  <motion.div
                    key="checkout-step-3"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.24, ease: "easeOut" }}
                    className="space-y-5"
                  >
                    <div className="border-b border-[#F3EAE2] pb-4">
                      <h2 className="mt-1 font-['Playfair_Display',Georgia,serif] text-2xl font-medium text-[#3D1023]">
                        Select Your Dispatch Preference
                      </h2>
                    </div>

                    <Controller
                      name="delivery_mode"
                      control={control}
                      render={({ field }) => (
                        <div className="grid grid-cols-1 gap-4">
                          {DELIVERY_OPTIONS.map((option) => {
                            const OptionIcon = option.icon;
                            const isSelected = field.value === option.value;
                            return (
                              <motion.button
                                key={option.value}
                                type="button"
                                whileHover={{ y: -2 }}
                                whileTap={{ scale: 0.995 }}
                                onClick={() => field.onChange(option.value)}
                                className={`relative flex cursor-pointer items-start gap-4 rounded-2xl border p-5 text-left transition ${
                                  isSelected
                                    ? "border-[#641B32] bg-[#FCF7F1] shadow-[0_10px_28px_-14px_rgba(100,27,50,0.45)]"
                                    : "border-[#E3D6CB] bg-[#FFFDF9] hover:border-[#C39A52]"
                                }`}
                              >
                                <div
                                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl transition ${
                                    isSelected
                                      ? "bg-gradient-to-b from-[#7B1E3E] to-[#521026] text-[#FFF9F2]"
                                      : "bg-[#F3EAE2] text-[#641B32]"
                                  }`}
                                >
                                  <OptionIcon className="h-5 w-5" />
                                </div>

                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <p className="text-sm font-bold text-[#3D1023]">
                                        {option.title}
                                      </p>
                                      <span className="rounded-full border border-[#C39A52]/50 bg-white px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#8E6528]">
                                        {option.badge}
                                      </span>
                                    </div>
                                    <span className="text-xs font-semibold text-[#641B32]">
                                      {option.eta}
                                    </span>
                                  </div>
                                  <p className="mt-1.5 text-xs leading-relaxed text-[#5B2A3C]/85">
                                    {option.description}
                                  </p>
                                </div>

                                <span
                                  className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition ${
                                    isSelected
                                      ? "border-[#641B32] bg-[#641B32] text-white"
                                      : "border-[#CBBDB1] bg-white"
                                  }`}
                                >
                                  {isSelected && (
                                    <Check
                                      className="h-3 w-3"
                                      strokeWidth={2.8}
                                    />
                                  )}
                                </span>
                              </motion.button>
                            );
                          })}
                        </div>
                      )}
                    />
                  </motion.div>
                )}

                {activeStep === 4 && (
                  <motion.div
                    key="checkout-step-4"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.24, ease: "easeOut" }}
                    className="space-y-5"
                  >
                    <div className="border-b border-[#F3EAE2] pb-4">
                      <h2 className="mt-1 font-['Playfair_Display',Georgia,serif] text-2xl font-medium text-[#3D1023]">
                        Choose Payment Method
                      </h2>
                    </div>

                    <Controller
                      name="payment_method"
                      control={control}
                      render={({ field }) => (
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          {PAYMENT_OPTIONS.map((option) => {
                            const PayIcon = option.icon;
                            const isSelected = field.value === option.value;
                            return (
                              <motion.button
                                key={option.value}
                                type="button"
                                whileHover={{ y: -2 }}
                                whileTap={{ scale: 0.99 }}
                                onClick={() => field.onChange(option.value)}
                                className={`flex cursor-pointer flex-col justify-between rounded-2xl border p-5 text-left transition ${
                                  isSelected
                                    ? "border-[#641B32] bg-[#FCF7F1] shadow-[0_10px_28px_-14px_rgba(100,27,50,0.45)]"
                                    : "border-[#E3D6CB] bg-[#FFFDF9] hover:border-[#C39A52]"
                                }`}
                              >
                                <div>
                                  <div className="flex items-center justify-between gap-2">
                                    <div
                                      className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                                        isSelected
                                          ? "bg-gradient-to-b from-[#7B1E3E] to-[#521026] text-[#FFF9F2]"
                                          : "bg-[#F3EAE2] text-[#641B32]"
                                      }`}
                                    >
                                      <PayIcon className="h-5 w-5" />
                                    </div>
                                    <span className="rounded-full border border-[#C39A52]/45 bg-white px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#8E6528]">
                                      {option.badge}
                                    </span>
                                  </div>
                                  <p className="mt-3 text-sm font-bold text-[#3D1023]">
                                    {option.title}
                                  </p>
                                  <p className="mt-0.5 text-[11px] font-medium text-[#641B32]/80">
                                    {option.subtitle}
                                  </p>
                                  <p className="mt-2 text-xs leading-relaxed text-[#6F545E]">
                                    {option.description}
                                  </p>
                                </div>
                              </motion.button>
                            );
                          })}
                        </div>
                      )}
                    />

                    <AnimatePresence>
                      {watchedPaymentMethod === "manual_upi" && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.25 }}
                          className="overflow-hidden"
                        >
                          <div className="rounded-2xl border border-[#C39A52]/70 bg-gradient-to-br from-[#FFF9F2] to-[#F7ECDF] p-5 text-xs shadow-xs">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#8E6528]">
                                  Verified UPI Vault
                                </p>
                                <p className="mt-0.5 text-sm font-bold text-[#3D1023]">
                                  {checkoutConfig.upi_payee_name}
                                </p>
                              </div>
                              <div className="rounded-xl bg-white px-3.5 py-2 text-right shadow-xs">
                                <p className="text-[10px] uppercase tracking-wider text-[#7B616A]">
                                  Payable Total
                                </p>
                                <p className="text-base font-bold text-[#641B32]">
                                  {formatINR(summary.totalAmount)}
                                </p>
                              </div>
                            </div>

                            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#D8BE94] bg-white px-4 py-2.5">
                              <div>
                                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#7B616A]">
                                  UPI ID / VPA
                                </p>
                                <p className="select-all font-mono text-sm font-bold text-[#3D1023]">
                                  {checkoutConfig.upi_vpa}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={handleCopyUpi}
                                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#641B32]/30 bg-[#FCF7F1] px-3.5 py-1.5 text-[11px] font-semibold text-[#641B32] transition hover:bg-[#641B32] hover:text-white"
                              >
                                <Copy className="h-3.5 w-3.5" />
                                {copiedUpi ? "Copied!" : "Copy VPA"}
                              </button>
                            </div>

                            <p className="mt-3 leading-relaxed text-[#5B2A3C]/85">
                              Complete payment in any UPI app and paste your
                              12-digit UTR / Reference number below (or submit
                              it later inside My Orders). Status updates to Paid
                              once Finance verifies the transfer.
                            </p>

                            <div className="mt-3">
                              <Controller
                                name="upi_utr"
                                control={control}
                                render={({ field }) => (
                                  <EditorialInput
                                    {...field}
                                    label="UTR / Reference Number"
                                    optional
                                    icon={FileText}
                                    placeholder="e.g. 412345678901"
                                  />
                                )}
                              />
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                )}

                {activeStep === 5 && (
                  <motion.div
                    key="checkout-step-5"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.24, ease: "easeOut" }}
                    className="space-y-5"
                  >
                    <div className="border-b border-[#F3EAE2] pb-4">
                      <h2 className="mt-1 font-['Playfair_Display',Georgia,serif] text-2xl font-medium text-[#3D1023]">
                        Review &amp; Authorize Acquisition
                      </h2>
                    </div>

                    <div className="rounded-2xl border border-[#EADCD0] bg-[#FAF5F0]/75 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EADCD0] pb-2.5">
                        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#641B32]">
                          Pieces, Tailoring &amp; Privileges
                        </p>
                        <span className="text-[11px] font-medium text-[#7B616A]">
                          {(summary.lineItems || []).length} line item(s)
                        </span>
                      </div>

                      <div className="mt-3 space-y-2.5">
                        {(summary.lineItems || []).map((line) => {
                          const matchedItem = items.find(
                            (i) => i.id === line.cart_item_id,
                          );
                          const itemOptions =
                            line.custom_options_json ||
                            line.custom_options ||
                            matchedItem?.custom_options_json ||
                            matchedItem?.custom_options ||
                            {};
                          const selectedAddons =
                            getSelectedAddonList(itemOptions);
                          const measurements =
                            getMeasurementEntries(itemOptions);
                          const qty = Math.max(1, Number(line.quantity || 1));
                          const perAddon = Number(line.addon_fee || 0);
                          const lineAddonsTotal = Number(
                            line.addon_subtotal ?? perAddon * qty,
                          );
                          const lineBaseTotal = Number(
                            line.base_subtotal ??
                              Math.max(
                                0,
                                Number(line.line_subtotal || 0) -
                                  lineAddonsTotal,
                              ),
                          );

                          return (
                            <div
                              key={line.cart_item_id}
                              className="rounded-xl border border-[#EADCD0] bg-white px-3.5 py-2.5"
                            >
                              <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                  <p className="text-xs font-semibold text-[#3D1023]">
                                    {line.product_name}
                                  </p>
                                  <p className="mt-0.5 text-[11px] text-[#7B616A]">
                                    {line.color_name
                                      ? `${line.color_name} · `
                                      : ""}
                                    {line.size || "Free Size"} &middot; Qty{" "}
                                    {qty}
                                  </p>
                                </div>
                                <div className="shrink-0 text-right">
                                  <p className="text-xs font-bold text-[#3D1023]">
                                    {formatINR(line.line_subtotal)}
                                  </p>
                                  {lineAddonsTotal > 0 && (
                                    <p className="text-[10px] text-[#7B616A]">
                                      Base {formatINR(lineBaseTotal)} + Extras{" "}
                                      {formatINR(lineAddonsTotal)}
                                    </p>
                                  )}
                                </div>
                              </div>

                              {(selectedAddons.length > 0 ||
                                measurements.length > 0 ||
                                itemOptions.blouse_stitching_notes) && (
                                <div className="mt-2 flex flex-wrap gap-1.5 border-t border-[#F3EAE2] pt-2">
                                  {selectedAddons.map((addon) => (
                                    <span
                                      key={addon.key}
                                      className="inline-flex items-center rounded-full border border-[#D9A0A9]/50 bg-[#FAF5F0] px-2 py-0.5 text-[10px] font-semibold text-[#641B32]"
                                    >
                                      + {addon.label} ({formatINR(addon.price)})
                                    </span>
                                  ))}
                                  {measurements.length > 0 && (
                                    <span className="w-full rounded-lg border border-[#EADCD0] bg-[#FAF5F0] px-2.5 py-1 text-[10.5px] font-medium text-[#3D1023]">
                                      <strong className="text-[#641B32]">
                                        Captured Measurements:
                                      </strong>{" "}
                                      {measurements
                                        .map((m) => `${m.label}: ${m.value}`)
                                        .join(" · ")}
                                    </span>
                                  )}
                                  {itemOptions.blouse_stitching_notes && (
                                    <span className="w-full text-[11px] text-[#5B2A3C]">
                                      Tailoring Notes:{" "}
                                      {itemOptions.blouse_stitching_notes}
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {(summary.coupon?.code ||
                        Number(summary.addonsTotal) > 0) && (
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#EADCD0] pt-2.5 text-xs">
                          {Number(summary.addonsTotal) > 0 && (
                            <span className="font-medium text-[#5B2A3C]">
                              Tailoring &amp; Gifting Included:{" "}
                              <strong className="text-[#641B32]">
                                +{formatINR(summary.addonsTotal)}
                              </strong>
                            </span>
                          )}
                          {summary.coupon?.code && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                              <Tag className="h-3 w-3" />
                              Coupon {summary.coupon.code}: -
                              {formatINR(summary.discountAmount)}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                      <div className="rounded-2xl border border-[#E5D7CB] bg-[#FCF7F1]/65 p-4 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-bold uppercase tracking-wider text-[#8E6528]">
                            Patron Contact
                          </span>
                          <button
                            type="button"
                            onClick={() => setActiveStep(0)}
                            className="cursor-pointer font-semibold text-[#641B32] underline underline-offset-2"
                          >
                            Edit
                          </button>
                        </div>
                        <p className="mt-2 font-semibold text-[#3D1023]">
                          {watchedValues.customer_name}
                        </p>
                        <p className="text-[#5B2A3C]">
                          {watchedValues.customer_email}
                        </p>
                        <p className="text-[#5B2A3C]">
                          {watchedValues.customer_phone}
                        </p>
                      </div>

                      <div className="rounded-2xl border border-[#E5D7CB] bg-[#FCF7F1]/65 p-4 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-bold uppercase tracking-wider text-[#8E6528]">
                            Deliver To
                          </span>
                          <button
                            type="button"
                            onClick={() => setActiveStep(1)}
                            className="cursor-pointer font-semibold text-[#641B32] underline underline-offset-2"
                          >
                            Edit
                          </button>
                        </div>
                        <p className="mt-2 font-semibold text-[#3D1023]">
                          {watchedValues.recipient_name} ({watchedValues.phone})
                        </p>
                        <p className="text-[#5B2A3C]">
                          {watchedValues.address_line1}
                          {watchedValues.taluka ? `, ${watchedValues.taluka}` : ""}
                          , {watchedValues.city}
                          {watchedValues.district &&
                          watchedValues.district !== watchedValues.city
                            ? ` (${watchedValues.district})`
                            : ""}
                        </p>
                        <p className="text-[#5B2A3C]">
                          {watchedValues.state} &ndash; {watchedValues.pincode}
                        </p>
                      </div>

                      <div className="rounded-2xl border border-[#E5D7CB] bg-[#FCF7F1]/65 p-4 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-bold uppercase tracking-wider text-[#8E6528]">
                            Dispatch Mode
                          </span>
                          <button
                            type="button"
                            onClick={() => setActiveStep(3)}
                            className="cursor-pointer font-semibold text-[#641B32] underline underline-offset-2"
                          >
                            Change
                          </button>
                        </div>
                        <p className="mt-2 font-semibold text-[#3D1023]">
                          {watchedDeliveryMode === "own_partner"
                            ? "Taantira White-Glove Partner (GPS + OTP)"
                            : "Insured National Air Courier"}
                        </p>
                      </div>

                      <div className="rounded-2xl border border-[#E5D7CB] bg-[#FCF7F1]/65 p-4 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-bold uppercase tracking-wider text-[#8E6528]">
                            Payment Method
                          </span>
                          <button
                            type="button"
                            onClick={() => setActiveStep(4)}
                            className="cursor-pointer font-semibold text-[#641B32] underline underline-offset-2"
                          >
                            Change
                          </button>
                        </div>
                        <p className="mt-2 font-semibold text-[#3D1023]">
                          {watchedPaymentMethod === "manual_upi"
                            ? "Direct UPI Transfer"
                            : "Cash on Delivery (COD)"}
                        </p>
                        {watchedPaymentMethod === "manual_upi" &&
                          watchedValues.upi_utr && (
                            <p className="mt-0.5 font-mono text-[11px] text-[#641B32]">
                              UTR: {watchedValues.upi_utr}
                            </p>
                          )}
                      </div>
                    </div>

                    <Controller
                      name="notes"
                      control={control}
                      render={({ field }) => (
                        <EditorialInput
                          {...field}
                          label="Boutique Styling / Delivery Notes"
                          optional
                          icon={Sparkles}
                          placeholder="Gift wrapping request, gate code, or saree fall/picot instructions..."
                        />
                      )}
                    />

                    {submitErr && (
                      <Alert severity="error" className="rounded-xl text-xs">
                        {submitErr}
                      </Alert>
                    )}
                  </motion.div>
                )}

                {activeStep === 6 && orderConfirmation && (
                  <motion.div
                    key="checkout-step-6"
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.35, ease: "easeOut" }}
                    className="mx-auto max-w-2xl py-6 text-center"
                  >
                    <motion.div
                      initial={{ scale: 0.6, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{
                        type: "spring",
                        stiffness: 260,
                        damping: 20,
                        delay: 0.1,
                      }}
                      className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-[#C39A52] bg-[#FCF7F1] text-emerald-700 shadow-sm"
                    >
                      <CheckCircle2 className="h-9 w-9" />
                    </motion.div>

                    <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#8E6528]">
                      Taantira Receipt
                    </p>
                    <h2 className="mt-1.5 font-['Playfair_Display',Georgia,serif] text-3xl font-medium text-[#3D1023]">
                      Order Reserved With Care
                    </h2>
                    <p className="mt-2 font-mono text-base font-bold tracking-[0.16em] text-[#641B32]">
                      {orderConfirmation.order?.order_number}
                    </p>

                    <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                      <span className="inline-flex items-center gap-2 rounded-full border border-[#C39A52]/40 bg-[#FCF7F1] px-4 py-1.5 text-xs text-[#641B32]">
                        <span>Payment Status:</span>
                        <strong className="uppercase">
                          {orderConfirmation.order?.payment_status?.replace(
                            /_/g,
                            " ",
                          )}
                        </strong>
                      </span>
                      {orderConfirmation.receiptEmail?.recipient && (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-1.5 text-xs font-medium text-emerald-800">
                          <Mail className="h-3.5 w-3.5" />
                          {orderConfirmation.receiptEmail.delivered
                            ? `Itemized bill emailed to ${orderConfirmation.receiptEmail.recipient}`
                            : `Receipt ready for ${orderConfirmation.receiptEmail.recipient}`}
                        </span>
                      )}
                    </div>

                    {orderConfirmation.order?.delivery_otp_code && (
                      <div className="mx-auto mt-6 max-w-sm rounded-2xl border border-[#C39A52] bg-gradient-to-b from-[#FFF9F2] to-[#F7ECDF] p-5 text-xs shadow-xs">
                        <p className="font-bold uppercase tracking-wider text-[#641B32]">
                          Your Secure Handover OTP
                        </p>
                        <p className="mt-2 font-mono text-3xl font-bold tracking-[0.35em] text-[#3D1023]">
                          {orderConfirmation.order.delivery_otp_code}
                        </p>
                        <p className="mt-2 text-[#641B32]/80">
                          Present this code strictly to the Taantira partner
                          when inspecting and accepting your parcel.
                        </p>
                      </div>
                    )}

                    <div className="mt-8 flex flex-wrap justify-center gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          downloadOrderInvoice(orderConfirmation.order)
                        }
                        className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#C39A52] bg-[#FFF9F2] px-6 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#641B32] shadow-sm transition hover:bg-[#F5E7E8]"
                      >
                        <FileText className="h-4 w-4 text-[#C39A52]" />
                        Download Order Receipt (Bill)
                      </button>
                      <Link
                        to={`/account/orders/${orderConfirmation.order?.id}`}
                        className="inline-flex items-center gap-2 rounded-full bg-gradient-to-b from-[#7B1E3E] to-[#521026] px-7 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#FFF9F2] shadow-md transition hover:from-[#872345] hover:to-[#5C132B]"
                      >
                        Track Order &amp; Invoice
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                      <Link
                        to="/store"
                        className="inline-flex items-center gap-2 rounded-full border border-[#641B32]/40 bg-white px-7 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#641B32] transition hover:bg-[#FCF7F1]"
                      >
                        Continue Shopping
                      </Link>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {activeStep < 6 && (
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#F2E8DF] pt-5">
                  <button
                    type="button"
                    disabled={activeStep === 0}
                    onClick={() => setActiveStep((s) => Math.max(0, s - 1))}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#E3D6CB] bg-white px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#641B32] transition hover:border-[#641B32]/40 hover:bg-[#FCF7F1] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Back
                  </button>

                  {activeStep < 5 ? (
                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.015 }}
                      whileTap={{ scale: 0.985 }}
                      onClick={handleNext}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-gradient-to-b from-[#7B1E3E] to-[#521026] px-7 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#FFF9F2] shadow-[0_10px_22px_-8px_rgba(82,16,38,0.65)] transition hover:from-[#872345] hover:to-[#5C132B]"
                    >
                      Continue to {CHECKOUT_STEPS[activeStep + 1]?.label}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </motion.button>
                  ) : (
                    <motion.button
                      type="submit"
                      whileHover={{ scale: 1.015 }}
                      whileTap={{ scale: 0.985 }}
                      disabled={isSubmitting}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-gradient-to-b from-[#7B1E3E] to-[#521026] px-8 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#FFF9F2] shadow-[0_10px_22px_-8px_rgba(82,16,38,0.65)] transition hover:from-[#872345] hover:to-[#5C132B] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <Lock className="h-3.5 w-3.5" />
                      {isSubmitting
                        ? "Reserving Your Pieces..."
                        : "Confirm & Place Order"}
                    </motion.button>
                  )}
                </div>
              )}
            </form>
          </div>
        </div>

        {activeStep < 6 && (
          <div className="lg:col-span-5 xl:col-span-4">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.08 }}
              className="overflow-hidden rounded-[26px] border border-[#DFCEBF] bg-white shadow-[0_14px_40px_-20px_rgba(61,16,35,0.22)] lg:sticky lg:top-24"
            >
              <div className="border-b border-[#EFE3D7] bg-gradient-to-r from-[#FCF7F1] to-[#F7ECE1] px-6 py-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-['Playfair_Display',Georgia,serif] text-xl font-medium text-[#3D1023]">
                    Summary
                  </h2>
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#641B32] shadow-2xs">
                    {items.reduce((s, i) => s + Number(i.quantity || 1), 0)}{" "}
                    piece(s)
                  </span>
                </div>
              </div>

              <div className="p-6">
                <div className="max-h-96 space-y-3.5 overflow-y-auto border-b border-[#F2E8DF] pb-4 pr-1">
                  {(summary.lineItems || []).map((line) => {
                    const matchedItem = items.find(
                      (i) => i.id === line.cart_item_id,
                    );
                    const thumb =
                      line.image_url ||
                      getPreferredVariantImage(
                        matchedItem?.product,
                        matchedItem?.variant,
                      ) ||
                      "/assets/products/saree-burgundy.jpg";

                    const itemOptions =
                      line.custom_options_json ||
                      line.custom_options ||
                      matchedItem?.custom_options_json ||
                      matchedItem?.custom_options ||
                      {};
                    const selectedAddons = getSelectedAddonList(itemOptions);
                    const itemMeasurements = getMeasurementEntries(itemOptions);
                    const qty = Math.max(1, Number(line.quantity || 1));
                    const perAddon = Number(line.addon_fee || 0);
                    const lineAddonsTotal = Number(
                      line.addon_subtotal ?? perAddon * qty,
                    );
                    const lineBaseTotal = Number(
                      line.base_subtotal ??
                        Math.max(
                          0,
                          Number(line.line_subtotal || 0) - lineAddonsTotal,
                        ),
                    );

                    const cat =
                      matchedItem?.product?.primaryCategory ||
                      matchedItem?.product?.category;
                    const parentCat = cat?.parent;
                    const itemSupportsBlouse = Boolean(
                      cat?.supports_blouse_option ??
                        parentCat?.supports_blouse_option,
                    );
                    const itemSupportsPetticoat = Boolean(
                      cat?.supports_petticoat_option ??
                        parentCat?.supports_petticoat_option,
                    );
                    const itemSupportsGift =
                      cat?.supports_gift_options !== undefined
                        ? Boolean(cat.supports_gift_options)
                        : parentCat?.supports_gift_options !== undefined
                          ? Boolean(parentCat.supports_gift_options)
                          : true;
                    const hasAnyCustomSupport =
                      itemSupportsBlouse ||
                      itemSupportsPetticoat ||
                      itemSupportsGift;
                    const isExpanded =
                      expandedAddonItemId === line.cart_item_id;

                    return (
                      <div
                        key={line.cart_item_id}
                        className="rounded-xl border border-[#F2E8DF] bg-[#FAF5F0]/45 p-2.5"
                      >
                        <div className="flex items-start gap-3">
                          <img
                            src={thumb}
                            alt={line.product_name}
                            className="h-14 w-11 shrink-0 rounded-xl border border-[#E5D7CB] object-cover object-top"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-semibold text-[#3D1023]">
                              {line.product_name}
                            </p>
                            <p className="mt-0.5 text-[11px] text-[#7B616A]">
                              {line.color_name ? `${line.color_name} · ` : ""}
                              {line.size || "Free Size"} &middot; Qty {qty}
                            </p>
                            {lineAddonsTotal > 0 && (
                              <p className="mt-0.5 text-[10px] font-medium text-[#641B32]">
                                Base {formatINR(lineBaseTotal)} + Extras{" "}
                                {formatINR(lineAddonsTotal)}
                              </p>
                            )}
                          </div>
                          <span className="shrink-0 text-xs font-bold text-[#3D1023]">
                            {formatINR(line.line_subtotal)}
                          </span>
                        </div>

                        {(selectedAddons.length > 0 ||
                          itemMeasurements.length > 0 ||
                          itemOptions.blouse_stitching_notes) && (
                          <div className="mt-2 flex flex-wrap gap-1">
                            {selectedAddons.map((addon) => (
                              <span
                                key={addon.key}
                                className="inline-flex items-center rounded-full border border-[#D9A0A9]/50 bg-white px-2 py-0.5 text-[10px] font-semibold text-[#641B32]"
                              >
                                + {addon.shortLabel || addon.label} (
                                {formatINR(addon.price)})
                              </span>
                            ))}
                            {itemMeasurements.length > 0 && (
                              <span className="w-full rounded-md border border-[#EADCD0] bg-white px-2 py-1 text-[10px] font-medium text-[#3D1023]">
                                <strong className="text-[#641B32]">
                                  Measurements:
                                </strong>{" "}
                                {itemMeasurements
                                  .map((m) => `${m.label}: ${m.value}`)
                                  .join(" · ")}
                              </span>
                            )}
                            {itemOptions.blouse_stitching_notes && (
                              <span className="w-full text-[10px] text-[#5B2A3C]">
                                Note: {itemOptions.blouse_stitching_notes}
                              </span>
                            )}
                          </div>
                        )}

                        {hasAnyCustomSupport && (
                          <div className="mt-2">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedAddonItemId(
                                  isExpanded ? null : line.cart_item_id,
                                )
                              }
                              className="text-[11px] font-semibold text-[#641B32] underline-offset-2 hover:underline"
                            >
                              {isExpanded
                                ? "Hide Tailoring & Gifting"
                                : selectedAddons.length > 0
                                  ? "Edit Tailoring & Gifting"
                                  : "+ Add Tailoring or Gift Wrap"}
                            </button>

                            {isExpanded && (
                              <div className="mt-2 space-y-1.5 rounded-lg border border-[#E5D7CB] bg-white p-2.5 text-[11px]">
                                {(itemSupportsBlouse || itemSupportsPetticoat) && (
                                  <div className="space-y-1.5 border-b border-[#F2E8DF] pb-2">
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#8E6528]">
                                      Ready-to-Wear
                                    </span>
                                    <div className="flex flex-wrap gap-1">
                                      {[
                                        { value: null, label: "None" },
                                        {
                                          value: "free_size",
                                          label: `Free Size (${formatINR(ADDON_FEES.ready_to_wear_free)})`,
                                        },
                                        {
                                          value: "customise",
                                          label: `Customise (${formatINR(ADDON_FEES.ready_to_wear_custom)})`,
                                        },
                                      ].map((opt) => {
                                        const isRtw =
                                          (itemOptions.ready_to_wear || null) ===
                                          opt.value;
                                        return (
                                          <button
                                            key={opt.label}
                                            type="button"
                                            onClick={() =>
                                              handleUpdateAddonOptions(
                                                line.cart_item_id,
                                                {
                                                  ...itemOptions,
                                                  ready_to_wear: opt.value,
                                                },
                                              )
                                            }
                                            className={`cursor-pointer rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                                              isRtw
                                                ? "border-[#641B32] bg-[#641B32] text-white"
                                                : "border-[#E5D7CB] bg-[#FAF5F0] text-[#3D1023]"
                                            }`}
                                          >
                                            {opt.label}
                                          </button>
                                        );
                                      })}
                                    </div>
                                    {itemOptions.ready_to_wear === "customise" && (
                                      <div className="grid grid-cols-3 gap-1.5 pt-1">
                                        {[
                                          { key: "hip_in", label: "Hip (in)" },
                                          { key: "waist_in", label: "Waist (in)" },
                                          { key: "length_in", label: "Length (in)" },
                                        ].map((fld) => (
                                          <input
                                            key={`${line.cart_item_id}-${fld.key}-${itemOptions.measurements?.[fld.key] || ""}`}
                                            type="number"
                                            min="10"
                                            max="90"
                                            step="0.5"
                                            defaultValue={
                                              itemOptions.measurements?.[
                                                fld.key
                                              ] || ""
                                            }
                                            placeholder={fld.label}
                                            onKeyDown={(e) => {
                                              if (e.key === "Enter") {
                                                e.preventDefault();
                                                e.currentTarget.blur();
                                              }
                                            }}
                                            onBlur={(e) => {
                                              const nextVal =
                                                e.target.value.trim();
                                              const prevVal =
                                                itemOptions.measurements?.[
                                                  fld.key
                                                ] || "";
                                              if (nextVal !== prevVal) {
                                                handleUpdateAddonOptions(
                                                  line.cart_item_id,
                                                  {
                                                    ...itemOptions,
                                                    measurements: {
                                                      ...(itemOptions.measurements ||
                                                        {}),
                                                      [fld.key]:
                                                        nextVal || null,
                                                    },
                                                  },
                                                );
                                              }
                                            }}
                                            className="w-full rounded-md border border-[#D9A0A9]/60 px-2 py-1 text-[10.5px] text-[#3D1023] placeholder:text-[#9E848E] focus:border-[#641B32] focus:outline-none"
                                          />
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                )}
                                {itemSupportsBlouse && (
                                  <div className="space-y-1.5">
                                    <label className="flex cursor-pointer items-center justify-between gap-2 text-[#3D1023]">
                                      <span className="flex items-center gap-1.5">
                                        <input
                                          type="checkbox"
                                          checked={Boolean(
                                            itemOptions.matching_blouse,
                                          )}
                                          onChange={(e) =>
                                            handleUpdateAddonOptions(
                                              line.cart_item_id,
                                              {
                                                ...itemOptions,
                                                matching_blouse:
                                                  e.target.checked,
                                              },
                                            )
                                          }
                                          className="h-3.5 w-3.5 accent-[#641B32]"
                                        />
                                        Tailored Blouse
                                      </span>
                                      <span className="font-semibold text-[#641B32]">
                                        +{formatINR(ADDON_FEES.matching_blouse)}
                                      </span>
                                    </label>
                                    {itemOptions.matching_blouse && (
                                      <input
                                        type="text"
                                        key={`${line.cart_item_id}-${itemOptions.blouse_stitching_notes || ""}`}
                                        defaultValue={
                                          itemOptions.blouse_stitching_notes ||
                                          ""
                                        }
                                        placeholder="Blouse size / notes (press Enter to save)"
                                        onKeyDown={(e) => {
                                          if (e.key === "Enter") {
                                            e.preventDefault();
                                            e.currentTarget.blur();
                                          }
                                        }}
                                        onBlur={(e) => {
                                          const nextNote =
                                            e.target.value.trim();
                                          if (
                                            nextNote !==
                                            (itemOptions.blouse_stitching_notes ||
                                              "")
                                          ) {
                                            handleUpdateAddonOptions(
                                              line.cart_item_id,
                                              {
                                                ...itemOptions,
                                                blouse_stitching_notes:
                                                  nextNote,
                                              },
                                            );
                                          }
                                        }}
                                        className="w-full rounded-lg border border-[#D9A0A9]/60 px-2.5 py-1.5 text-[11px] text-[#3D1023] placeholder:text-[#9E848E] focus:border-[#641B32] focus:outline-none"
                                      />
                                    )}
                                  </div>
                                )}

                                {itemSupportsPetticoat && (
                                  <label className="flex cursor-pointer items-center justify-between gap-2 text-[#3D1023]">
                                    <span className="flex items-center gap-1.5">
                                      <input
                                        type="checkbox"
                                        checked={Boolean(itemOptions.petticoat)}
                                        onChange={(e) =>
                                          handleUpdateAddonOptions(
                                            line.cart_item_id,
                                            {
                                              ...itemOptions,
                                              petticoat: e.target.checked,
                                            },
                                          )
                                        }
                                        className="h-3.5 w-3.5 accent-[#641B32]"
                                      />
                                      Cotton Satin Petticoat
                                    </span>
                                    <span className="font-semibold text-[#641B32]">
                                      +{formatINR(ADDON_FEES.petticoat)}
                                    </span>
                                  </label>
                                )}

                                {itemSupportsGift && (
                                  <div className="grid grid-cols-1 gap-1.5 pt-0.5 sm:grid-cols-3">
                                    <label className="flex cursor-pointer items-center justify-between gap-1 text-[#3D1023]">
                                      <span className="flex items-center gap-1">
                                        <input
                                          type="checkbox"
                                          checked={Boolean(
                                            itemOptions.gift_wrap,
                                          )}
                                          onChange={(e) =>
                                            handleUpdateAddonOptions(
                                              line.cart_item_id,
                                              {
                                                ...itemOptions,
                                                gift_wrap: e.target.checked,
                                              },
                                            )
                                          }
                                          className="h-3.5 w-3.5 accent-[#641B32]"
                                        />
                                        Gift Wrap
                                      </span>
                                      <span className="font-semibold text-[#641B32]">
                                        +{formatINR(ADDON_FEES.gift_wrap)}
                                      </span>
                                    </label>
                                    <label className="flex cursor-pointer items-center justify-between gap-1 text-[#3D1023]">
                                      <span className="flex items-center gap-1">
                                        <input
                                          type="checkbox"
                                          checked={Boolean(
                                            itemOptions.tote_bag,
                                          )}
                                          onChange={(e) =>
                                            handleUpdateAddonOptions(
                                              line.cart_item_id,
                                              {
                                                ...itemOptions,
                                                tote_bag: e.target.checked,
                                              },
                                            )
                                          }
                                          className="h-3.5 w-3.5 accent-[#641B32]"
                                        />
                                        Tote Bag
                                      </span>
                                      <span className="font-semibold text-[#641B32]">
                                        +{formatINR(ADDON_FEES.tote_bag)}
                                      </span>
                                    </label>
                                    <label className="flex cursor-pointer items-center justify-between gap-1 text-[#3D1023]">
                                      <span className="flex items-center gap-1">
                                        <input
                                          type="checkbox"
                                          checked={Boolean(
                                            itemOptions.gift_box,
                                          )}
                                          onChange={(e) =>
                                            handleUpdateAddonOptions(
                                              line.cart_item_id,
                                              {
                                                ...itemOptions,
                                                gift_box: e.target.checked,
                                              },
                                            )
                                          }
                                          className="h-3.5 w-3.5 accent-[#641B32]"
                                        />
                                        Keepsake Box
                                      </span>
                                      <span className="font-semibold text-[#641B32]">
                                        +{formatINR(ADDON_FEES.gift_box)}
                                      </span>
                                    </label>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="mt-4 space-y-2.5 border-b border-[#F2E8DF] pb-4">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#641B32]">
                      <Tag className="h-3.5 w-3.5" />
                      Privilege Coupon
                    </span>
                    {summary.coupon?.code && (
                      <button
                        type="button"
                        onClick={handleRemoveCoupon}
                        disabled={applyingCoupon}
                        className="text-[11px] font-semibold text-rose-700 underline-offset-2 hover:underline disabled:opacity-50"
                      >
                        Remove ({summary.coupon.code})
                      </button>
                    )}
                  </div>

                  {summary.coupon?.code && (
                    <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                      <span className="font-semibold">
                        Code {summary.coupon.code} applied
                      </span>
                      <span className="font-bold">
                        -{formatINR(summary.discountAmount)}
                      </span>
                    </div>
                  )}

                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={couponCodeInput}
                      onChange={(e) =>
                        setCouponCodeInput(e.target.value.toUpperCase())
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleApplyCoupon();
                        }
                      }}
                      placeholder="Enter code (e.g. TAANTIRA10)"
                      className="min-w-0 flex-1 rounded-xl border border-[#E5D7CB] bg-[#FAF5F0]/70 px-3 py-2 text-xs font-medium uppercase text-[#3D1023] placeholder:normal-case placeholder:text-[#9E848E] focus:border-[#641B32] focus:bg-white focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => handleApplyCoupon()}
                      disabled={applyingCoupon}
                      className="shrink-0 rounded-xl bg-[#641B32] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#4E1326] disabled:opacity-50"
                    >
                      {applyingCoupon ? "..." : "Apply"}
                    </button>
                  </div>

                  {availableCoupons.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-[#7B616A]">
                        Available Privileges (tap to apply)
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {availableCoupons.map((coupon) => {
                          const isApplied =
                            summary.coupon?.code === coupon.code;
                          const label =
                            coupon.discount_type === "percentage"
                              ? `${Number(coupon.discount_value)}% OFF`
                              : `${formatINR(coupon.discount_value)} OFF`;
                          return (
                            <button
                              key={coupon.id || coupon.code}
                              type="button"
                              disabled={applyingCoupon}
                              onClick={() => handleApplyCoupon(coupon.code)}
                              className={`rounded-lg border px-2.5 py-1 text-left text-[10px] transition ${
                                isApplied
                                  ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                                  : "border-dashed border-[#D9A0A9] bg-[#FAF5F0] text-[#641B32] hover:border-[#641B32] hover:bg-white"
                              }`}
                            >
                              <span className="font-bold">{coupon.code}</span>
                              {" · "}
                              <span>{label}</span>
                              {Number(coupon.min_purchase_amount) > 0 && (
                                <span className="text-[#7B616A]">
                                  {" "}
                                  (Min {formatINR(coupon.min_purchase_amount)})
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {couponErr && (
                    <p className="rounded-lg bg-rose-50 px-2.5 py-1.5 text-[11px] font-medium text-rose-700">
                      {couponErr}
                    </p>
                  )}
                  {couponMsg && !couponErr && (
                    <p className="rounded-lg bg-emerald-50 px-2.5 py-1.5 text-[11px] font-medium text-emerald-700">
                      {couponMsg}
                    </p>
                  )}
                </div>

                <div className="mt-4 space-y-2.5 text-xs text-[#5B2A3C]">
                  <div className="flex justify-between">
                    <span>Items Base Total</span>
                    <span className="font-semibold text-[#3D1023]">
                      {formatINR(summary.itemsSubtotal ?? summary.subtotal)}
                    </span>
                  </div>
                  {Number(summary.addonsTotal) > 0 && (
                    <div className="flex justify-between text-[#641B32]">
                      <span>Tailoring &amp; Gifting Add-ons</span>
                      <span className="font-semibold">
                        +{formatINR(summary.addonsTotal)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-dashed border-[#EADCD0] pt-2">
                    <span>Subtotal</span>
                    <span className="font-semibold text-[#3D1023]">
                      {formatINR(summary.subtotal)}
                    </span>
                  </div>
                  {Number(summary.discountAmount) > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <span>
                        Privilege Coupon
                        {summary.coupon?.code ? ` (${summary.coupon.code})` : ""}
                      </span>
                      <span className="font-semibold">
                        -{formatINR(summary.discountAmount)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span>Taxes (GST Included)</span>
                    <span className="font-semibold text-[#3D1023]">
                      {formatINR(summary.taxAmount)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Insured Dispatch</span>
                    <span className="font-semibold text-emerald-700">
                      {Number(summary.shippingFee) === 0
                        ? "Complimentary"
                        : formatINR(summary.shippingFee)}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between border-t border-[#E5D7CB] pt-3.5">
                    <span className="text-sm font-bold uppercase tracking-wider text-[#3D1023]">
                      Total Payable
                    </span>
                    <span className="font-['Playfair_Display',Georgia,serif] text-2xl font-semibold text-[#641B32]">
                      {formatINR(summary.totalAmount)}
                    </span>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-3 gap-2 rounded-2xl border border-[#F0E5DB] bg-[#FCF7F1]/70 p-3 text-center">
                  <div className="flex flex-col items-center">
                    <Award className="h-4 w-4 text-[#C39A52]" />
                    <span className="mt-1 text-[10px] font-medium leading-tight text-[#5B2A3C]">
                      Handloom
                      <br />
                      Verified
                    </span>
                  </div>
                  <div className="flex flex-col items-center border-x border-[#E5D7CB]">
                    <ShieldCheck className="h-4 w-4 text-[#C39A52]" />
                    <span className="mt-1 text-[10px] font-medium leading-tight text-[#5B2A3C]">
                      Insured
                      <br />
                      Transit
                    </span>
                  </div>
                  <div className="flex flex-col items-center">
                    <Truck className="h-4 w-4 text-[#C39A52]" />
                    <span className="mt-1 text-[10px] font-medium leading-tight text-[#5B2A3C]">
                      OTP
                      <br />
                      Handover
                    </span>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </div>
    </div>
  );
}
