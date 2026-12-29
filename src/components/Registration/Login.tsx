import React, { useState } from "react";
import { fetchFn } from "../../utils/fetchFn";
import safeAsync from "../../utils/safeAsync";
import { useLocation, useNavigate } from "react-router-dom";
import { useAppDispatch } from "../../hooks/hooks";
import { setUser } from "../../redux/authSlice";
import { useDialog } from "../../Context/DialogueContext";
import { waitForBackend } from "../../utils/waitForBackend";

const Login: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useAppDispatch();
  const { alert } = useDialog();
  const [username, setUsername] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);

  const handleLogin = async (e: React.SyntheticEvent) => {
    e.preventDefault();

    const trimmedUsername = username.trim();

    const isValidEmail = trimmedUsername.includes("@");
    const isValidMobile = /^\d{10}$/.test(trimmedUsername);

    if ((!isValidEmail && !isValidMobile) || !password) {
      alert({
        title: "Invalid Credentials",
        message: "Please enter a valid email or 10-digit mobile number and password.",
      });
      return;
    }

    setLoading(true);

    try {
      // Wait until Render backend is ready.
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
            username: trimmedUsername,
            password,
          },
        }),
      );

      if (err) {
        alert({ title: "Login failed!", message: `Oops: ${err.message}` });
        return;
      }

      if (data.user) {
        dispatch(setUser(data.user));
      }

      const from = location.state?.from;

      const redirectTo =
        from?.pathname?.startsWith("/") && !from.pathname.startsWith("//")
          ? from.pathname
          : `/dashboard/${data.user.role}`;

      navigate(redirectTo, { replace: true });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-slate-50 h-[70vh] w-full max-w-md mx-auto">
      <form onSubmit={handleLogin} className="mt-20 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
        <div className="mb-7">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">Welcome back!</h1>
          <p className="mt-2 text-sm text-slate-500">Login to continue to Printerly</p>
        </div>

        <div className="space-y-4">
          <div>
            <label htmlFor="username" className="block text-sm font-medium text-slate-700 mb-1.5">
              Email or Mobile Number
            </label>

            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              type="text"
              name="username"
              id="username"
              autoComplete="username"
              placeholder="Enter email or 10-digit mobile number"
              className="w-full px-4 py-3 text-sm text-slate-900 bg-white border border-slate-200 rounded-xl outline-none transition-all placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-slate-700 mb-1.5">
              Password
            </label>

            <input
              onChange={(e) => setPassword(e.target.value)}
              value={password}
              type="password"
              name="password"
              id="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              className="w-full px-4 py-3 text-sm text-slate-900 bg-white border border-slate-200 rounded-xl outline-none transition-all placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className={`hover:cursor-pointer w-full mt-6 inline-flex items-center justify-center px-5 py-3 text-sm font-semibold text-white rounded-xl shadow-sm transition-all hover:bg-indigo-700 active:scale-[0.98] focus:outline-none focus:ring-4 focus:ring-indigo-500/20 disabled:cursor-not-allowed ${!loading ? "bg-indigo-600" : "bg-indigo-400"}`}
        >
          {loading ? "Logging You in.." : "Login"}
        </button>
      </form>
    </div>
  );
};

export default Login;
