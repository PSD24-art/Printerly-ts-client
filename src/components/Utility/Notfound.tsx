import { Link } from "react-router-dom";
import { FileQuestion, ArrowLeft, Home } from "lucide-react";

const Notfound = () => {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-6">
      <div className="max-w-md w-full text-center">
        {/* Illustration */}
        <div className="relative mx-auto mb-8 w-32 h-32 flex items-center justify-center">
          <div className="absolute inset-0 bg-blue-100 rounded-full" />
          <FileQuestion size={64} strokeWidth={1.5} className="relative text-blue-600" />
        </div>

        {/* Error Code */}
        <h1 className="text-7xl font-extrabold text-blue-600 tracking-tight">404</h1>

        <h2 className="mt-4 text-2xl font-bold text-slate-800">Oops! Page not found</h2>

        <p className="mt-3 text-sm leading-6 text-slate-500">
          Looks like this page got lost in the printing process. The page you're looking for doesn't exist or may have
          been moved.
        </p>

        {/* Actions */}
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            to="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2
            rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white
            hover:bg-blue-700 transition-colors shadow-sm"
          >
            <Home size={17} />
            Back to Home
          </Link>

          <button
            onClick={() => window.history.back()}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2
            rounded-lg border border-slate-200 bg-white px-6 py-3
            text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <ArrowLeft size={17} />
            Go Back
          </button>
        </div>

        {/* Branding */}
        <p className="mt-12 text-sm font-medium text-slate-400">
          <span className="text-blue-600 font-bold">Printerly</span> · Printing made simple.
        </p>
      </div>
    </div>
  );
};

export default Notfound;
