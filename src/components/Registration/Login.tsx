import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff, FileText, Loader2, Lock, ArrowRight } from "lucide-react";

import { fetchFn } from "../../utils/fetchFn";
import safeAsync from "../../utils/safeAsync";
import { useAppDispatch, useAppSelector } from "../../hooks/hooks";
import { setUser } from "../../redux/authSlice";
import { useDialog } from "../../Context/DialogueContext";
import { waitForBackend } from "../../utils/waitForBackend";

const Login: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useAppDispatch();
  const { alert } = useDialog();

  const selectedFiles = useAppSelector((state) => state.selectedFiles.files);

  const hasPendingOrder = selectedFiles.length > 0;

  const totalPages = selectedFiles.reduce((sum, item) => sum + (item.pages || 0), 0);

  const [mobile, setMobile] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleMobileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digitsOnly = e.target.value.replace(/\D/g, "").slice(0, 10);
    setMobile(digitsOnly);
  };

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (loading) return;

    const isValidMobile = /^[6-9]\d{9}$/.test(mobile);

    if (!isValidMobile || !password) {
      alert({
        title: "Invalid Credentials",
        message: "Please enter a valid 10-digit mobile number and your password.",
      });
      return;
    }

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

      const [data, err] = await safeAsync(
        fetchFn("/auth/login", {
          method: "POST",
          body: {
            mobile,
            password,
          },
        }),
      );

      if (err) {
        alert({
          title: "Login failed!",
          message: `Oops: ${err.message}`,
        });
        return;
      }

      if (!data?.user) {
        alert({
          title: "Login failed!",
          message: "Unable to retrieve your account details.",
        });
        return;
      }

      dispatch(setUser(data.user));

      const from = location.state?.from;

      const redirectTo =
        from?.pathname?.startsWith("/") && !from.pathname.startsWith("//")
          ? `${from.pathname}${from.search || ""}${from.hash || ""}`
          : `/dashboard/${data.user.role}`;

      navigate(redirectTo, { replace: true });
    } catch (error) {
      alert({
        title: "Login failed!",
        message: error instanceof Error ? error.message : "Something went wrong. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100dvh-5rem)] bg-slate-50 flex items-center justify-center px-4 py-5">
      <div className="mx-auto w-full max-w-md">
        {/* HEADER */}
        <div className="mb-4 text-center">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {hasPendingOrder ? "Welcome back!" : "Welcome back!"}
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            {hasPendingOrder ? "Sign in to complete your print order." : "Login to continue to Printerly."}
          </p>
        </div>
        {/* PENDING ORDER BANNER */}
        {hasPendingOrder && (
          <div className="mb-3 flex items-center gap-3 rounded-xl border border-indigo-100 bg-indigo-50/70 px-3.5 py-3">
            <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-indigo-600 shadow-sm">
              <FileText className="h-4 w-4" />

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
                {" · "}Login to continue.
              </p>
            </div>

            <span className="shrink-0 text-xs font-semibold text-indigo-600">Almost there!</span>
          </div>
        )}

        {/* LOGIN CARD */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <form onSubmit={handleLogin} className="space-y-3.5">
            {/* MOBILE */}
            <div>
              <label htmlFor="mobile" className="mb-1 block text-sm font-medium text-slate-700">
                Mobile number
              </label>

              <div className="flex overflow-hidden rounded-xl border border-slate-200 bg-white transition focus-within:border-indigo-500 focus-within:ring-4 focus-within:ring-indigo-500/10">
                <span className="flex items-center border-r border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-slate-600">
                  +91
                </span>

                <input
                  value={mobile}
                  onChange={handleMobileChange}
                  type="tel"
                  inputMode="numeric"
                  pattern="[0-9]{10}"
                  maxLength={10}
                  name="mobile"
                  id="mobile"
                  autoComplete="tel-national"
                  placeholder="98765 43210"
                  disabled={loading}
                  className="w-full min-w-0 bg-white px-3.5 py-3 text-sm font-medium tracking-wide text-slate-900 outline-none placeholder:text-slate-400"
                />
              </div>
            </div>

            {/* PASSWORD */}
            <div>
              <label htmlFor="password" className="mb-1 block text-sm font-medium text-slate-700">
                Password
              </label>

              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                <input
                  onChange={(e) => setPassword(e.target.value)}
                  value={password}
                  type={showPassword ? "text" : "password"}
                  name="password"
                  id="password"
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  disabled={loading}
                  className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-11 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  disabled={loading}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-50 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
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
                  {hasPendingOrder ? "Restoring your order..." : "Logging you in..."}
                </>
              ) : (
                <>
                  {hasPendingOrder ? "Login & Continue to Order" : "Login"}
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          {/* REGISTER */}
          <p className="mt-4 border-t border-slate-100 pt-4 text-center text-sm text-slate-500">
            New to Printerly?{" "}
            <Link
              to="/register/customer"
              state={location.state}
              className="font-semibold text-indigo-600 hover:text-indigo-700"
            >
              {hasPendingOrder ? "Quick register to continue" : "Create an account"}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
