import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff, User, Lock, Loader2, ArrowRight, Printer } from "lucide-react";

import { fetchFn } from "../../utils/fetchFn";
import { useAppDispatch, useAppSelector } from "../../hooks/hooks";
import { setUser } from "../../redux/authSlice";
import { useDialog } from "../../Context/DialogueContext";
import { waitForBackend } from "../../utils/waitForBackend";

type FormErrors = {
  name?: string;
  mobile?: string;
  password?: string;
};

const CustomerRegister: React.FC = () => {
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});

  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useAppDispatch();
  const { alert } = useDialog();

  const clearError = (field: keyof FormErrors) => {
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  //Redux slice for selected files
  const selectedFiles = useAppSelector((state) => state.selectedFiles.files);

  const hasPendingOrder = selectedFiles.length > 0;

  const totalPages = selectedFiles.reduce((sum, item) => sum + (item.pages || 0), 0);

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    if (!name.trim()) {
      newErrors.name = "Full name is required";
    } else if (name.trim().length < 3) {
      newErrors.name = "Name must contain at least 3 characters";
    }

    if (!mobile) {
      newErrors.mobile = "Mobile number is required";
    } else if (!/^[6-9]\d{9}$/.test(mobile)) {
      newErrors.mobile = "Enter a valid 10-digit mobile number";
    }

    if (!password) {
      newErrors.password = "Password is required";
    } else if (password.length < 8) {
      newErrors.password = "Password must contain at least 8 characters";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleFormSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (loading || !validateForm()) return;

    setLoading(true);

    try {
      const isReady = await waitForBackend();

      if (!isReady) {
        alert({
          title: "Server unavailable",
          message: "Printerly servers are taking longer than expected. Please try again.",
        });
        return;
      }

      const data = await fetchFn("/register/customer", {
        method: "POST",
        body: {
          name: name.trim(),
          mobile,
          password,
        },
      });

      if (!data.user) {
        throw new Error("Unable to retrieve your account details.");
      }

      dispatch(setUser(data.user));

      const from = location.state?.from;

      const redirectTo =
        from?.pathname?.startsWith("/") && !from.pathname.startsWith("//")
          ? `${from.pathname}${from.search || ""}${from.hash || ""}`
          : `/dashboard/${data.user.role}`;

      navigate(redirectTo, { replace: true });
    } catch (e) {
      alert({
        title: "Registration failed",
        message: e instanceof Error ? e.message : "Unable to create your account. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  const inputClass = (field: keyof FormErrors) =>
    `w-full rounded-xl border ${
      errors[field] ? "border-red-400" : "border-slate-200"
    } bg-white py-3 pl-10 pr-4 text-sm text-slate-900 outline-none transition
    placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10`;

  const FieldError = ({ field }: { field: keyof FormErrors }) =>
    errors[field] ? <p className="mt-1 text-xs font-medium text-red-600">{errors[field]}</p> : null;

  return (
    <div className="min-h-[calc(100dvh-5rem)] bg-slate-50 flex items-center justify-center px-4 py-5">
      <div className="mx-auto w-full max-w-md">
        {/* HEADER */}
        <div className="mb-4 text-center">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {hasPendingOrder ? "Let's get your order ready!" : "Create your account"}
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            {hasPendingOrder
              ? "Just a few details before you can place your print order."
              : "Join Printerly and print without standing in queues."}
          </p>
        </div>
        {/* PENDING ORDER BANNER */}
        {hasPendingOrder && (
          <div className="mb-3 flex items-center gap-3 rounded-xl border border-indigo-100 bg-indigo-50/70 px-3.5 py-3">
            <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-indigo-600 shadow-sm">
              <Printer className="h-4.5 w-4.5" />

              <span className="absolute -right-1 -top-1 flex h-3 w-3">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-50" />
                <span className="relative inline-flex h-3 w-3 rounded-full border-2 border-white bg-amber-500" />
              </span>
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-800">Your print order is waiting!</p>

              <p className="mt-0.5 text-xs text-slate-500">
                {selectedFiles.length} {selectedFiles.length === 1 ? "file" : "files"}
                {totalPages > 0 && ` · ${totalPages} pages`}
                {" · "}Complete your details to continue.
              </p>
            </div>

            <span className="shrink-0 text-xs font-semibold text-indigo-600">Almost there!</span>
          </div>
        )}
        {/* FORM CARD */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <form onSubmit={handleFormSubmit} className="space-y-3.5" noValidate>
            {/* NAME */}
            <div>
              <label htmlFor="customer-name" className="mb-1 block text-sm font-medium text-slate-700">
                Full name
              </label>

              <div className="relative">
                <User className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                <input
                  id="customer-name"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    clearError("name");
                  }}
                  placeholder="Enter your full name"
                  disabled={loading}
                  className={inputClass("name")}
                />
              </div>

              <FieldError field="name" />
            </div>

            {/* MOBILE */}
            <div>
              <label htmlFor="customer-mobile" className="mb-1 block text-sm font-medium text-slate-700">
                Mobile number
              </label>

              <div
                className={`flex overflow-hidden rounded-xl border ${
                  errors.mobile ? "border-red-400" : "border-slate-200"
                } focus-within:border-indigo-500 focus-within:ring-4 focus-within:ring-indigo-500/10`}
              >
                <span className="flex items-center border-r border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-slate-600">
                  +91
                </span>

                <input
                  id="customer-mobile"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  maxLength={10}
                  value={mobile}
                  onChange={(e) => {
                    setMobile(e.target.value.replace(/\D/g, "").slice(0, 10));
                    clearError("mobile");
                  }}
                  placeholder="98765 43210"
                  disabled={loading}
                  className="w-full min-w-0 bg-white px-3.5 py-3 text-sm outline-none placeholder:text-slate-400"
                />
              </div>

              <FieldError field="mobile" />
            </div>

            {/* PASSWORD */}
            <div>
              <label htmlFor="customer-password" className="mb-1 block text-sm font-medium text-slate-700">
                Password
              </label>

              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                <input
                  id="customer-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    clearError("password");
                  }}
                  placeholder="Minimum 8 characters"
                  disabled={loading}
                  className={`${inputClass("password")} pr-11`}
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  disabled={loading}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>

              <FieldError field="password" />
            </div>

            {/* SUBMIT */}
            <button
              type="submit"
              disabled={loading}
              className="mt-1 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 active:scale-[0.99] focus:outline-none focus:ring-4 focus:ring-indigo-500/20 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Setting up your account...
                </>
              ) : (
                <>
                  {hasPendingOrder ? "Continue to your order" : "Get started"}
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          {/* LOGIN */}
          <p className="mt-4 border-t border-slate-100 pt-4 text-center text-sm text-slate-500">
            Already have an account?{" "}
            <Link to="/login" state={location.state} className="font-semibold text-indigo-600 hover:text-indigo-700">
              Login
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default CustomerRegister;
