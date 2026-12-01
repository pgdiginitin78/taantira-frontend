import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useForm, Controller } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { Alert, Button, Rating, TextField } from "@mui/material";
import { ArrowLeft, CheckCircle2, MessageSquare, Send, Star } from "lucide-react";
import api from "../services/api";
import { useAuthStore } from "../store/useAuthStore";
import { useAuthModalStore } from "../store/useAuthModalStore";
import { reviewValidationSchema } from "../validations/schemas";
import { formatDateOnly, formatINR } from "../utils/formatters";

export default function ProductReviewsPage() {
  const { slug } = useParams();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const openAuthModal = useAuthModalStore((s) => s.openAuthModal);
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reviewMsg, setReviewMsg] = useState("");
  const [reviewErr, setReviewErr] = useState("");
  const [questionText, setQuestionText] = useState("");
  const [questionMsg, setQuestionMsg] = useState("");
  const [questionErr, setQuestionErr] = useState("");

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: yupResolver(reviewValidationSchema),
    defaultValues: { rating: 5, title: "", comment: "" },
  });

  const loadProduct = useCallback(() => {
    api
      .get(`/products/${slug}`)
      .then((res) => {
        setProduct(res.data?.data?.product || null);
        setError("");
      })
      .catch((err) =>
        setError(err.response?.data?.message || "Unable to load product reviews."),
      )
      .finally(() => setLoading(false));
  }, [slug]);

  useEffect(() => {
    let active = true;
    api
      .get(`/products/${slug}`)
      .then((res) => {
        if (!active) return;
        setProduct(res.data?.data?.product || null);
        setError("");
      })
      .catch((err) => {
        if (active) {
          setError(err.response?.data?.message || "Unable to load product reviews.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  const reviews = useMemo(() => product?.reviews || [], [product]);
  const questions = useMemo(() => product?.questions || [], [product]);

  const breakdown = useMemo(() => {
    const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    for (const r of reviews) {
      const k = Math.min(5, Math.max(1, Number(r.rating || 5)));
      counts[k] += 1;
    }
    return counts;
  }, [reviews]);

  const onSubmitReview = async (values) => {
    if (!product?.id) return;
    setReviewMsg("");
    setReviewErr("");
    try {
      await api.post("/reviews", {
        product_id: product.id,
        rating: Number(values.rating),
        title: values.title || null,
        comment: values.comment,
      });
      setReviewMsg("Thank you! Your review has been published.");
      reset({ rating: 5, title: "", comment: "" });
      loadProduct();
    } catch (err) {
      setReviewErr(err.response?.data?.message || "Unable to submit review.");
    }
  };

  const onSubmitQuestion = async (e) => {
    e.preventDefault();
    if (!product?.id || questionText.trim().length < 5) {
      setQuestionErr("Enter a question of at least 5 characters.");
      return;
    }
    setQuestionMsg("");
    setQuestionErr("");
    try {
      await api.post(`/products/${product.id}/questions`, {
        question: questionText.trim(),
      });
      setQuestionMsg("Question submitted to Taantira weaving specialists.");
      setQuestionText("");
      loadProduct();
    } catch (err) {
      setQuestionErr(err.response?.data?.message || "Unable to post question.");
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 text-sm text-[#641B32]">
        Loading verified reviews &amp; questions...
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <Alert severity="error">{error || "Product not found."}</Alert>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#D9A0A9]/40 pb-5">
        <div>
          <Link
            to={`/products/${product.slug}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#641B32] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to {product.name}
          </Link>
          <h1 className="mt-2 font-serif text-3xl font-bold text-[#3D1023]">
            Client Reviews &amp; Artisan Q&amp;A
          </h1>
          <p className="text-xs text-[#641B32]/80">
            {product.name} &bull; {product.fabric} &bull;{" "}
            <strong>{formatINR(product.sale_price || product.base_price)}</strong>
          </p>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-[#C39A52]/40 bg-white px-5 py-3 shadow-xs">
          <div className="text-center">
            <p className="font-serif text-3xl font-bold text-[#641B32]">
              {Number(product.rating_avg || 0).toFixed(1)}
            </p>
            <p className="text-[11px] text-[#641B32]/75">
              {reviews.length} {reviews.length === 1 ? "review" : "reviews"}
            </p>
          </div>
          <Rating value={Number(product.rating_avg || 0)} precision={0.5} readOnly />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-bold text-[#3D1023]">Rating Breakdown</h2>
            <div className="mt-3 space-y-2 text-xs">
              {[5, 4, 3, 2, 1].map((stars) => {
                const count = breakdown[stars] || 0;
                const pct = reviews.length ? Math.round((count / reviews.length) * 100) : 0;
                return (
                  <div key={stars} className="flex items-center gap-2">
                    <span className="inline-flex w-10 items-center gap-0.5 font-semibold text-[#3D1023]">
                      {stars} <Star className="h-3 w-3 fill-[#C39A52] text-[#C39A52]" />
                    </span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#F5E7E8]">
                      <div
                        className={`h-full rounded-full bg-[#641B32] ${
                          pct >= 80
                            ? "w-4/5"
                            : pct >= 50
                            ? "w-1/2"
                            : pct >= 25
                            ? "w-1/4"
                            : pct > 0
                            ? "w-2"
                            : "w-0"
                        }`}
                      />
                    </div>
                    <span className="w-8 text-right text-[#641B32]/75">{count}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-5 shadow-sm">
            <h2 className="text-base font-bold text-[#3D1023]">Write a Review</h2>
            {!isAuthenticated ? (
              <div className="mt-3 space-y-3 text-xs text-[#641B32]/85">
                <p>Sign in to share your fit, weave, and drape experience.</p>
                <button
                  type="button"
                  onClick={() => openAuthModal("login", `/products/${product.slug}/reviews`)}
                  className="inline-block cursor-pointer rounded-full bg-[#641B32] px-5 py-2 font-semibold text-[#FFF9F2]"
                >
                  Sign In to Review
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit(onSubmitReview)}
                className="mt-4 flex flex-col gap-3"
              >
                {reviewMsg && <Alert severity="success">{reviewMsg}</Alert>}
                {reviewErr && <Alert severity="error">{reviewErr}</Alert>}
                <div>
                  <p className="mb-1 text-xs font-semibold text-[#3D1023]">Your Rating</p>
                  <Controller
                    name="rating"
                    control={control}
                    render={({ field }) => (
                      <Rating
                        value={Number(field.value)}
                        onChange={(_e, val) => field.onChange(val || 5)}
                      />
                    )}
                  />
                </div>
                <Controller
                  name="title"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      size="small"
                      label="Review Title (Optional)"
                      error={Boolean(errors.title)}
                      helperText={errors.title?.message}
                    />
                  )}
                />
                <Controller
                  name="comment"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      size="small"
                      multiline
                      rows={3}
                      label="Your Review"
                      error={Boolean(errors.comment)}
                      helperText={errors.comment?.message}
                    />
                  )}
                />
                <Button
                  type="submit"
                  variant="contained"
                  color="primary"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? "Submitting..." : "Submit Review"}
                </Button>
              </form>
            )}
          </div>
        </div>

        <div className="space-y-6 lg:col-span-7">
          <div className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-6 shadow-sm">
            <h2 className="text-base font-bold text-[#3D1023]">
              Verified Customer Reviews ({reviews.length})
            </h2>
            {reviews.length === 0 ? (
              <p className="mt-3 text-xs text-[#641B32]/75">
                No reviews published for this weave yet. Be the first client to share feedback!
              </p>
            ) : (
              <div className="mt-4 divide-y divide-[#F5E7E8]">
                {reviews.map((rev) => (
                  <article key={rev.id} className="space-y-1.5 py-4 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Rating value={Number(rev.rating)} size="small" readOnly />
                        {rev.is_verified_purchase && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                            <CheckCircle2 className="h-3 w-3" /> Verified Buyer
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-[#641B32]/70">
                        {formatDateOnly(rev.created_at)}
                      </span>
                    </div>
                    {rev.title && (
                      <h3 className="text-sm font-bold text-[#3D1023]">{rev.title}</h3>
                    )}
                    <p className="text-xs leading-relaxed text-[#3D1023]/85">
                      {rev.comment}
                    </p>
                    <p className="text-[11px] font-medium text-[#A83F5E]">
                      — {rev.author?.full_name || "Taantira Client"}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-6 shadow-sm">
            <h2 className="flex items-center gap-2 text-base font-bold text-[#3D1023]">
              <MessageSquare className="h-4 w-4 text-[#641B32]" /> Questions &amp; Answers ({questions.length})
            </h2>

            {isAuthenticated ? (
              <form onSubmit={onSubmitQuestion} className="mt-4 flex flex-col gap-2.5">
                {questionMsg && <Alert severity="success">{questionMsg}</Alert>}
                {questionErr && <Alert severity="error">{questionErr}</Alert>}
                <div className="flex gap-2">
                  <TextField
                    size="small"
                    fullWidth
                    value={questionText}
                    onChange={(e) => setQuestionText(e.target.value)}
                    placeholder="Ask about pallu weight, zari purity, or blouse fabric..."
                  />
                  <Button
                    type="submit"
                    variant="outlined"
                    color="primary"
                    startIcon={<Send className="h-3.5 w-3.5" />}
                  >
                    Ask
                  </Button>
                </div>
              </form>
            ) : (
              <p className="mt-2 text-xs text-[#641B32]/80">
                <button
                  type="button"
                  onClick={() => openAuthModal("login", `/products/${product.slug}/reviews`)}
                  className="cursor-pointer font-semibold text-[#641B32] underline"
                >
                  Sign in
                </button>{" "}
                to ask a question about this piece.
              </p>
            )}

            <div className="mt-4 space-y-3 text-xs">
              {questions.length === 0 ? (
                <p className="text-[#641B32]/75">No questions asked yet.</p>
              ) : (
                questions.map((q) => (
                  <div key={q.id} className="rounded-xl bg-[#FFF9F2] p-3.5">
                    <p className="font-bold text-[#3D1023]">Q: {q.question}</p>
                    <p className="mt-1 text-[#641B32]/85">
                      {q.answer ? `A: ${q.answer}` : "Awaiting specialist response."}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
