import React, { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";

import safeAsync from "../utils/safeAsync";
import { fetchFn } from "../utils/fetchFn";
import { getPdfPageCount } from "../utils/pdf";
import calculatePrice, { type PrintConfig } from "../utils/calculatePrice";
import type { PriceBreakdown, ShopDetails } from "../types/shopPricing.types";
import { useAppDispatch, useAppSelector } from "../hooks/hooks";
import { useDialog } from "../Context/DialogueContext";
import {
  addFiles,
  updateFile,
  updateFilePrintConfig,
  removeFile,
  clearFiles,
  type SelectedFile,
} from "../redux/selectedFilesSlice";
import type { Shop } from "../types/shop.types";
import type { Order } from "../types/shopkeeperDash";
import {
  ArrowLeft,
  Clock3,
  ExternalLink,
  Files,
  FileText,
  FileType,
  IndianRupee,
  Layers,
  Loader2,
  MapPin,
  Minus,
  Plus,
  Printer,
  ReceiptText,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Star,
  Store,
  Trash2,
  UploadCloud,
} from "lucide-react";

interface ShopResponse {
  success: boolean;
  message: string;
  shop: Shop;
}

interface PlacedOrderRes {
  success: boolean;
  message: string;
  order: Order;
}

const defaultPrintConfig: PrintConfig = {
  copies: 1,
  colorMode: "black_white",
  pageSize: "A4",
  printSide: "single",
  binding: false,
  lamination: false,
};

const emptyPriceBreakdown: PriceBreakdown = {
  printingCost: 0,
  bindingCost: 0,
  laminationCost: 0,
  totalPrice: 0,
  printableSheets: 0,
};

const ShopOrderPage: React.FC = () => {
  const user = useAppSelector((state) => state.auth.user);
  const selectedFiles = useAppSelector((state) => state.selectedFiles.files);

  const dispatch = useAppDispatch();
  const { shopId } = useParams<{ shopId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { alert, confirm } = useDialog();

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [shop, setShop] = useState<ShopDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [isDragActive, setIsDragActive] = useState(false);

  // ----------------------------------------
  // Fetch shop details
  // ----------------------------------------

  useEffect(() => {
    const fetchShopDetails = async () => {
      if (!shopId) {
        setLoading(false);
        return;
      }

      setLoading(true);

      const [data, err] = await safeAsync(
        fetchFn<ShopResponse>(`/customer/shop/${shopId}`, {
          method: "GET",
        }),
      );

      if (err || !data?.success) {
        alert({
          title: "Cannot get shop",
          message: "Failed to load shop details.",
        });
        navigate(-1);
        return;
      }

      setShop(data.shop);
      setLoading(false);
    };

    fetchShopDetails();
  }, [shopId, navigate]);

  // ----------------------------------------
  // Per-file price calculation
  // ----------------------------------------

  const filePriceBreakdowns = useMemo(() => {
    if (!shop) return [];

    return selectedFiles.map((item) => {
      if (item.loading || item.pages <= 0) {
        return {
          file: item.file,
          price: emptyPriceBreakdown,
        };
      }

      return {
        file: item.file,
        price: calculatePrice(item.pages, item.printConfig, shop.pricing),
      };
    });
  }, [selectedFiles, shop]);

  const totalPages = useMemo(() => selectedFiles.reduce((total, item) => total + item.pages, 0), [selectedFiles]);
  console.log("filePriceBreakdowns:", filePriceBreakdowns);
  const totalPrice = useMemo(
    () => filePriceBreakdowns.reduce((total, item) => total + item.price.totalPrice, 0),
    [filePriceBreakdowns],
  );

  // ----------------------------------------
  // Update one file's print settings
  // ----------------------------------------

  const handlePrintConfigChange = (id: string, updates: Partial<PrintConfig>) => {
    dispatch(
      updateFilePrintConfig({
        id,
        updates,
      }),
    );
  };

  // ----------------------------------------
  // File handling
  // ----------------------------------------

  const handleFiles = async (files: FileList | File[]) => {
    const fileArray = Array.from(files);

    const pdfFiles = fileArray.filter((file) => file.type === "application/pdf");

    const invalidFiles = fileArray.filter((file) => file.type !== "application/pdf");

    if (invalidFiles.length > 0) {
      alert({
        title: "PDFs only",
        message: "Only PDF files are allowed.",
      });
    }

    if (pdfFiles.length === 0) return;

    const newFiles: SelectedFile[] = pdfFiles.map((file) => ({
      id: crypto.randomUUID(),
      file,
      pages: 0,
      loading: true,
      printConfig: { ...defaultPrintConfig },
    }));

    dispatch(addFiles(newFiles));

    for (const selectedFile of newFiles) {
      try {
        const pages = await getPdfPageCount(selectedFile.file);

        dispatch(
          updateFile({
            file: selectedFile.file,
            pages,
            loading: false,
          }),
        );
      } catch (error) {
        console.error(`Failed to read PDF: ${selectedFile.file.name}`, error);

        dispatch(removeFile(selectedFile.file));

        alert({
          title: "Unable to read PDF",
          message: `Could not read ${selectedFile.file.name}.`,
        });
      }
    }
  };

  const handleRemoveFile = (file: File) => {
    dispatch(removeFile(file));
  };

  // ----------------------------------------
  // Drag and drop
  // ----------------------------------------

  const handleDrag = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();

    if (e.type === "dragenter" || e.type === "dragover") {
      setIsDragActive(true);
    }

    if (e.type === "dragleave") {
      setIsDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();

    setIsDragActive(false);

    if (e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files);
    }
  };

  // ----------------------------------------
  // Place order
  // ----------------------------------------

  const handlePlaceOrder = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!user) {
      navigate("/register/customer", {
        state: {
          from: {
            pathname: location.pathname,
          },
        },
      });
      return;
    }

    if (!shopId) {
      alert({
        title: "No shop ID",
        message: "Shop ID is missing.",
      });
      return;
    }

    if (selectedFiles.length === 0) {
      alert({
        title: "Upload PDF",
        message: "Please upload at least one PDF file.",
      });
      return;
    }

    if (selectedFiles.some((item) => item.loading)) {
      alert({
        title: "Please wait",
        message: "PDF page counts are still being calculated.",
      });
      return;
    }

    if (selectedFiles.some((item) => item.pages <= 0)) {
      alert({
        title: "Invalid PDF",
        message: "One or more PDFs have an invalid page count.",
      });
      return;
    }

    const isConfirmed = await confirm({
      title: "Review your order",
      message: (
        <div className="space-y-3 text-sm">
          <div className="flex justify-between">
            <span className="text-slate-500">PDF files</span>
            <span className="font-semibold">{selectedFiles.length}</span>
          </div>

          <div className="flex justify-between">
            <span className="text-slate-500">Total pages</span>
            <span className="font-semibold">{totalPages}</span>
          </div>

          <div className="space-y-2 border-t border-slate-200 pt-3">
            {selectedFiles.map((item) => {
              const price = filePriceBreakdowns.find((entry) => entry.file === item.file)?.price;

              return (
                <div key={`${item.file.name}-${item.file.lastModified}`} className="flex justify-between gap-3">
                  <span className="min-w-0 truncate text-slate-600">{item.file.name}</span>
                  <span className="shrink-0 font-medium">₹{(price?.totalPrice ?? 0).toFixed(2)}</span>
                </div>
              );
            })}
          </div>

          <div className="flex justify-between border-t border-slate-200 pt-3">
            <span className="font-semibold">Estimated total</span>
            <span className="text-lg font-bold text-indigo-600">₹{totalPrice.toFixed(2)}</span>
          </div>

          <p className="text-xs text-slate-500">Please verify your PDFs and print settings before placing the order.</p>
        </div>
      ),
    });

    if (!isConfirmed) return;

    setSubmitting(true);

    try {
      const formData = new FormData();

      formData.append("shopId", shopId);

      // Settings are aligned with documents by array index.
      const fileSettings = selectedFiles.map((item) => ({
        originalName: item.file.name,
        totalPages: item.pages,
        copies: item.printConfig.copies,
        colorMode: item.printConfig.colorMode,
        pageSize: item.printConfig.pageSize,
        printSide: item.printConfig.printSide,

        // These options are not exposed in the customer UI.
        binding: false,
        lamination: false,
      }));

      formData.append("fileSettings", JSON.stringify(fileSettings));

      selectedFiles.forEach((item) => {
        formData.append("documents", item.file);
      });

      const [data, err] = await safeAsync(
        fetchFn<PlacedOrderRes>("/customer/order", {
          method: "POST",
          body: formData,
        }),
      );

      if (err || !data?.success) {
        alert({
          title: "Order failed",
          message: data?.message || "Order placement failed.",
        });
        return;
      }

      dispatch(clearFiles());

      alert({
        title: "Success!",
        message: "Order placed successfully!",
      });
    } finally {
      setSubmitting(false);
    }
  };

  // ----------------------------------------
  // Loading states
  // ----------------------------------------

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-sm text-slate-600">Loading shop...</p>
      </div>
    );
  }

  if (!shop) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-sm text-slate-600">Shop not found.</p>
      </div>
    );
  }

  // ----------------------------------------
  // UI
  // ----------------------------------------

  return (
    <div className="min-h-[calc(100vh-5rem)] bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl">
        {/* Back navigation */}
        <button
          type="button"
          onClick={() => navigate("/dashboard/customer")}
          className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-indigo-600"
        >
          <ArrowLeft size={16} />
          Back to shops
        </button>

        {/* Shop details */}
        <div className="mb-5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="bg-linear-to from-indigo-50/70 via-white to-white p-4 sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-start gap-3">
                {/* Shop icon */}
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-indigo-100 bg-white text-indigo-600 shadow-sm">
                  <Store size={22} strokeWidth={1.8} />
                </div>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">{shop.shopName}</h1>

                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                        shop.isActive
                          ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100"
                          : "bg-red-50 text-red-700 ring-1 ring-red-100"
                      }`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${shop.isActive ? "bg-emerald-500" : "bg-red-500"}`} />
                      {shop.isActive ? "Open" : "Unavailable"}
                    </span>
                  </div>

                  <div className="mt-1.5 flex items-start gap-1.5 text-sm text-slate-500">
                    <MapPin size={15} className="mt-0.5 shrink-0 text-slate-400" />

                    <a
                      href={shop.locationUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="transition hover:text-indigo-700 hover:underline text-indigo-500"
                    >
                      Maps
                      <ExternalLink size={12} className="ml-1 inline-block" />
                    </a>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock3 size={14} className="text-indigo-500" />
                      {shop.openingHours}
                    </span>

                    <span className="inline-flex items-center gap-1.5">
                      <Star size={14} className="fill-amber-400 text-amber-400" />
                      <span className="font-medium text-slate-700">{shop.rating ?? "N/A"}</span>
                      <span>Rating</span>
                    </span>
                  </div>

                  {/* Shop services */}
                  <div className="mt-1.5 inline-flex max-w-full items-start gap-2 rounded-l px-2.5 ps-0 py-2">
                    <Printer size={14} className="mt-0.5 shrink-0 text-indigo-500" />
                    <span className="text-[11px] leading-relaxed text-slate-600">
                      Printing and other related services
                    </span>
                  </div>
                </div>
              </div>

              {/* Order prompt */}
              <div className="hidden shrink-0 rounded-xl border border-indigo-100 bg-indigo-50/70 px-3 py-2 text-center sm:block">
                <p className="text-[10px] font-medium text-indigo-500">Start your order</p>
                <p className="mt-0.5 text-xs font-bold text-indigo-700">Upload your PDFs</p>
              </div>
            </div>
          </div>
        </div>

        <form onSubmit={handlePlaceOrder} className="space-y-5">
          {/* Upload PDF */}
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:shadow-md sm:p-5">
            <div className="mb-3 flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-indigo-100 bg-indigo-50 text-indigo-600">
                <UploadCloud size={20} />
              </div>

              <div className="min-w-0 flex-1">
                <h2 className="text-base font-bold text-slate-900">Upload your PDFs</h2>
                <p className="mt-0.5 text-xs text-slate-500">Add the documents you want to print.</p>
              </div>

              <span className="hidden rounded-full bg-slate-50 px-2.5 py-1 text-[10px] font-medium text-slate-500 sm:inline-flex">
                PDF only
              </span>
            </div>

            <div
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`group cursor-pointer rounded-xl border-2 border-dashed px-4 py-7 text-center transition-all duration-200 sm:py-9 ${
                isDragActive
                  ? "border-indigo-500 bg-indigo-50"
                  : "border-slate-200 bg-slate-50/70 hover:border-indigo-300 hover:bg-indigo-50/30"
              }`}
            >
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-white text-indigo-600 shadow-sm transition group-hover:-translate-y-0.5 group-hover:shadow-md">
                <UploadCloud size={23} strokeWidth={1.8} />
              </div>

              <p className="mt-3 text-sm font-semibold text-slate-800">
                {isDragActive ? "Drop your PDFs here" : "Click to upload or drag PDFs here"}
              </p>

              <p className="mt-1 text-xs text-slate-500">Browse files from your device</p>

              <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5">
                <FileType size={13} className="text-red-500" />
                <span className="text-[10px] font-medium text-slate-500">PDF files only</span>
                <span className="mx-1 h-3 w-px bg-slate-200" />
                <ShieldCheck size={13} className="text-emerald-500" />
                <span className="text-[10px] font-medium text-slate-500">Secure upload</span>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="application/pdf,.pdf"
                multiple
                hidden
                onChange={(e) => {
                  if (e.target.files) {
                    handleFiles(e.target.files);
                  }
                  e.target.value = "";
                }}
              />
            </div>
          </section>

          {/* Individual PDF configurations */}
          {selectedFiles.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-indigo-100 bg-indigo-50 text-indigo-600">
                    <SlidersHorizontal size={18} />
                  </div>

                  <div>
                    <h2 className="text-base font-bold text-slate-900">Configure your PDFs</h2>
                    <p className="mt-0.5 text-[11px] text-slate-500">Customize each document individually.</p>
                  </div>
                </div>

                <span className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-600">
                  {selectedFiles.length} {selectedFiles.length === 1 ? "document" : "documents"}
                </span>
              </div>

              {selectedFiles.map((item, index) => {
                const price = filePriceBreakdowns[index]?.price;
                const config = item.printConfig;

                const selectedClass = "border-indigo-400 bg-indigo-50 text-indigo-700 shadow-sm";

                const defaultClass =
                  "border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:bg-slate-50";

                return (
                  <div
                    key={item.id}
                    className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm transition-all duration-200 hover:border-indigo-200 hover:shadow-md sm:p-4"
                  >
                    {/* File header */}
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-red-100 bg-red-50 text-red-600">
                        <FileText size={19} />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-800" title={item.file.name}>
                          {item.file.name}
                        </p>

                        <p className="text-[11px] text-slate-400">
                          {item.loading ? "Reading PDF..." : `${item.pages} pages`}
                        </p>
                      </div>

                      {item.loading ? (
                        <Loader2 size={16} className="animate-spin text-indigo-500" />
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleRemoveFile(item.file)}
                          className="rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-500"
                          aria-label={`Remove ${item.file.name}`}
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>

                    {/* Settings */}
                    <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-3">
                      {/* Copies */}
                      <div>
                        <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                          Copies
                        </label>

                        <div className="flex h-9 items-center justify-between rounded-lg border border-slate-200 bg-white px-2 shadow-sm">
                          <button
                            type="button"
                            disabled={item.loading || config.copies <= 1}
                            onClick={() =>
                              handlePrintConfigChange(item.id, {
                                copies: config.copies - 1,
                              })
                            }
                            className="rounded p-1 text-slate-600 transition hover:bg-indigo-50 hover:text-indigo-600 disabled:opacity-30"
                          >
                            <Minus size={14} />
                          </button>

                          <span className="text-sm font-semibold tabular-nums text-slate-800">{config.copies}</span>

                          <button
                            type="button"
                            disabled={item.loading || config.copies >= 100}
                            onClick={() =>
                              handlePrintConfigChange(item.id, {
                                copies: Math.min(100, config.copies + 1),
                              })
                            }
                            className="rounded p-1 text-slate-600 transition hover:bg-indigo-50 hover:text-indigo-600 disabled:opacity-30"
                          >
                            <Plus size={14} />
                          </button>
                        </div>
                      </div>

                      {/* Colour */}
                      <div>
                        <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                          Colour
                        </label>

                        <div className="flex h-9 rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                          <button
                            type="button"
                            disabled={item.loading}
                            onClick={() =>
                              handlePrintConfigChange(item.id, {
                                colorMode: "black_white",
                              })
                            }
                            className={`flex-1 rounded-md text-xs font-semibold transition ${
                              config.colorMode === "black_white" ? selectedClass : defaultClass
                            }`}
                          >
                            B&W
                          </button>

                          <button
                            type="button"
                            disabled={item.loading}
                            onClick={() =>
                              handlePrintConfigChange(item.id, {
                                colorMode: "color",
                              })
                            }
                            className={`flex-1 rounded-md text-xs font-semibold transition ${
                              config.colorMode === "color" ? selectedClass : defaultClass
                            }`}
                          >
                            Colour
                          </button>
                        </div>
                      </div>

                      {/* Paper size */}
                      <div>
                        <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                          Paper size
                        </label>

                        <div className="flex h-9 rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                          {(["A4", "A3", "Letter"] as const).map((size) => (
                            <button
                              key={size}
                              type="button"
                              disabled={item.loading}
                              onClick={() =>
                                handlePrintConfigChange(item.id, {
                                  pageSize: size,
                                })
                              }
                              className={`flex-1 rounded-md text-[11px] font-semibold transition ${
                                config.pageSize === size ? selectedClass : defaultClass
                              }`}
                            >
                              {size}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Print side */}
                      <div>
                        <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                          Print side
                        </label>

                        <div className="flex h-9 rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                          <button
                            type="button"
                            disabled={item.loading}
                            onClick={() =>
                              handlePrintConfigChange(item.id, {
                                printSide: "single",
                              })
                            }
                            className={`flex-1 rounded-md text-[11px] font-medium transition ${
                              config.printSide === "single" ? selectedClass : defaultClass
                            }`}
                          >
                            Single
                          </button>

                          <button
                            type="button"
                            disabled={item.loading}
                            onClick={() =>
                              handlePrintConfigChange(item.id, {
                                printSide: "double",
                              })
                            }
                            className={`flex-1 rounded-md text-[11px] font-medium transition ${
                              config.printSide === "double" ? selectedClass : defaultClass
                            }`}
                          >
                            Double
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Price footer */}
                    <div className="mt-3 flex items-center justify-between rounded-lg border border-indigo-100 bg-indigo-50/50 px-3 py-2">
                      <div className="flex items-center gap-2">
                        <IndianRupee size={14} className="text-indigo-500" />
                        <span className="text-xs font-medium text-slate-600">Estimated printing cost</span>
                      </div>

                      <span className="text-sm font-bold tabular-nums text-indigo-700">
                        {item.loading ? "Calculating..." : `₹${(price?.totalPrice ?? 0).toFixed(2)}`}
                      </span>
                    </div>
                  </div>
                );
              })}
            </section>
          )}

          {/* Combined order total */}
          {selectedFiles.length > 0 && (
            <section className="rounded-2xl border border-indigo-100 bg-white p-4 shadow-sm sm:p-5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-indigo-100 bg-indigo-50 text-indigo-600">
                  <ReceiptText size={18} />
                </div>

                <div>
                  <h2 className="text-base font-bold text-slate-900">Order summary</h2>
                  <p className="mt-0.5 text-[11px] text-slate-500">Review your printing order.</p>
                </div>
              </div>

              <div className="mt-4 space-y-2.5 text-sm">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-slate-500">
                    <Files size={14} />
                    PDF documents
                  </span>
                  <span className="font-semibold text-slate-800">{selectedFiles.length}</span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-slate-500">
                    <Layers size={14} />
                    Total pages
                  </span>
                  <span className="font-semibold text-slate-800">{totalPages}</span>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                <div>
                  <p className="text-sm font-bold text-slate-900">Estimated total</p>
                  <p className="mt-0.5 text-[10px] text-slate-400">Final amount subject to shop confirmation.</p>
                </div>

                <span className="text-2xl font-bold tabular-nums text-indigo-600">₹{totalPrice.toFixed(2)}</span>
              </div>
            </section>
          )}

          {/* Place order */}
          <button
            type="submit"
            disabled={submitting || selectedFiles.length === 0 || selectedFiles.some((file) => file.loading)}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-linear-to-r from-indigo-600 to-indigo-700 px-5 py-3.5 text-sm font-semibold text-white shadow-md shadow-indigo-200/60 transition-all hover:from-indigo-700 hover:to-indigo-800 hover:shadow-lg hover:shadow-indigo-200/70 active:scale-[0.99] focus:outline-none focus:ring-4 focus:ring-indigo-500/20 disabled:cursor-not-allowed disabled:from-slate-300 disabled:to-slate-300 disabled:shadow-none"
          >
            {submitting ? (
              <>
                <Loader2 size={17} className="animate-spin" />
                Placing order...
              </>
            ) : (
              <>
                <ShoppingBag size={17} />
                Place order
                {totalPrice > 0 && ` • ₹${totalPrice.toFixed(2)}`}
              </>
            )}
          </button>

          <p className="flex items-center justify-center gap-1.5 pb-4 text-center text-xs text-slate-400">
            <ShieldCheck size={13} />
            Your documents will be sent to {shop.shopName} for printing.
          </p>
        </form>
      </div>
    </div>
  );
};

export default ShopOrderPage;
