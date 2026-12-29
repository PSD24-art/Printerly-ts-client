import { useCallback, useEffect, useRef, useState } from "react";
import safeAsync from "../utils/safeAsync";
import { fetchFn } from "../utils/fetchFn";
import { useDialog } from "../Context/DialogueContext";
import { socket } from "../lib/socket.io";

import {
  Search,
  FileText,
  Package,
  CheckCircle2,
  ChevronRight,
  X,
  ExternalLink,
  XCircle,
  Mail,
  LoaderCircle,
  QrCode,
  KeyRound,
  RefreshCw,
  Copy,
  Phone,
  IndianRupee,
  Files,
  CalendarDays,
  Hash,
  UserRound,
} from "lucide-react";
import {
  orderActionConfig,
  type File,
  type FileRes,
  type Order,
  type OrderActionType,
  type OrderRes,
  type Shop,
  type ShopRes,
} from "../types/shopkeeperDash";
import { getStatusStyle } from "../utils/getStatusStyles";
import { PrinterlyQRCard } from "../components/Utility/PrinterlyQRCard";

const ShopkeeperDashboard: React.FC = () => {
  //Orders Loading
  const [ordersLoading, setOrdersLoading] = useState<boolean>(false);
  //QR code
  const [seeQr, setSeeQr] = useState<boolean>(false);
  //audio state
  const orderSoundRef = useRef<HTMLAudioElement | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(false);
  //dialogue imports
  const { alert, confirm, danger } = useDialog();
  //pdf states
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [loadingPdf, setLoadingPdf] = useState(false);

  //order completed
  const [orderTab, setOrderTab] = useState<"active" | "completed">("active");
  const [orderAction, setOrderAction] = useState<"accepting" | "rejecting" | "completing" | null>(null);

  const [shop, setShop] = useState<Shop | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const [files, setFiles] = useState<File[] | []>([]);
  const [filesLoading, setFilesLoading] = useState(false);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const [searchQuery, setSearchQuery] = useState("");

  //sound activation handler
  const enableNotificationSound = async () => {
    const audio = orderSoundRef.current;
    if (!audio) return;

    try {
      audio.currentTime = 0;
      audio.volume = 1;

      await audio.play();

      setSoundEnabled(true);
    } catch (error) {
      console.error("Unable to enable notification sound:", error);
      setSoundEnabled(false);
    }
  };

  //get pdfURL using blob
  useEffect(() => {
    if (!selectedFile) {
      setPdfUrl(null);
      return;
    }

    let objectUrl: string | null = null;
    const controller = new AbortController();

    const fetchPdf = async () => {
      try {
        setLoadingPdf(true);
        setPdfUrl(null);

        const apiUrl = `${import.meta.env.VITE_API_BASE_URL}/api/shopkeeper/files/${selectedFile._id}`;

        const response = await fetch(apiUrl, {
          credentials: "include",
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(`Failed to load PDF: ${response.status}`);
        }

        const blob = await response.blob();
        objectUrl = URL.createObjectURL(blob);
        setPdfUrl(objectUrl);
      } catch (error) {
        if (error instanceof Error && error.name !== "AbortError") {
          console.error("PDF preview failed:", error);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoadingPdf(false);
        }
      }
    };

    fetchPdf();

    return () => {
      controller.abort();

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [selectedFile?._id]);

  //get orders utility
  const getOrders = useCallback(async () => {
    try {
      setOrdersLoading(true);

      const [data, err] = await safeAsync(fetchFn<OrderRes>("/shopkeeper/orders"));

      if (err || !data?.success) {
        console.log("Unable to fetch orders", err);
        return;
      }
      setOrders(data.orders);
    } finally {
      setOrdersLoading(false);
    }
  }, []);

  //socket
  useEffect(() => {
    const handleConnect = () => {
      console.log("Connected to Socket.IO:", socket.id);
    };

    const handleDisconnect = () => {
      console.log("Disconnected from Socket.IO");
    };

    const handleNewOrder = (data: { orderId: string; shopId: string }) => {
      console.log("New order received:", data);

      getOrders();

      if (soundEnabled && orderSoundRef.current) {
        const audio = orderSoundRef.current;
        audio.currentTime = 0;

        audio.play().catch((err) => {
          console.error("Unable to play notification sound:", err);
        });
      }
    };

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("new-order", handleNewOrder);

    socket.connect();

    return () => {
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("new-order", handleNewOrder);

      socket.disconnect();
    };
  }, [getOrders, soundEnabled]);

  const handleOrderAction = async (action: OrderActionType) => {
    if (!selectedOrder?._id || orderAction) return;

    const config = orderActionConfig[action];
    const currentStatus = selectedOrder.status?.toLowerCase();

    // Prevent invalid status transitions.
    if (
      // (action === "accepting" && currentStatus !== "pending") ||
      (action === "rejecting" && currentStatus !== "pending") ||
      (action === "completing" && currentStatus !== "pending")
    ) {
      return;
    }

    const dialogOptions = {
      title: config.confirmTitle,
      message: config.confirmMessage,
      confirmText: config.confirmText,
      cancelText: config.cancelText,
    };

    let confirmed;
    if (action !== "accepting") {
      confirmed = config.dialogType === "danger" ? await danger(dialogOptions) : await confirm(dialogOptions);
    }

    if (!confirmed && action !== "accepting") return;

    setOrderAction(action);

    try {
      const [data, err] = await safeAsync(
        fetchFn(`/shopkeeper/orders/${selectedOrder._id}`, {
          method: "PATCH",
          body: { status: config.status },
        }),
      );

      if (err || !data?.success) {
        await alert({
          title: config.errorTitle,
          message: data?.message || config.errorMessage,
          confirmText: "Okay",
        });
        return;
      }

      const updatedOrder = {
        ...selectedOrder,
        status: config.status,
      };

      setOrders((prevOrders) => prevOrders.map((order) => (order._id === updatedOrder._id ? updatedOrder : order)));

      if (action === "accepting") {
        // Keep the accepted order selected.
        setSelectedOrder(updatedOrder);
      } else {
        // Select the next order from the current active orders.
        const nextActiveOrder = orders.find(
          (order) => order._id !== updatedOrder._id && order.status?.toLowerCase() !== "completed",
        );

        setSelectedOrder(nextActiveOrder ?? null);
      }

      if (action === "completing") {
        setOrderTab("active");
        setSearchQuery("");
      }

      if (action == "rejecting") {
        await alert({
          title: config.successTitle,
          message: config.successMessage,
          confirmText: "Okay",
        });
      }
    } catch (error) {
      console.error(`Failed to ${action} order`, error);

      await alert({
        title: config.errorTitle,
        message: config.errorMessage,
        confirmText: "Okay",
      });
    } finally {
      setOrderAction(null);
    }
  };

  //Fetch orders and Shop
  useEffect(() => {
    async function getShop() {
      const [data, err] = await safeAsync(fetchFn<ShopRes>("/shopkeeper/shop"));

      if (err) {
        console.log("Unable to fetch shop details", err);
        return;
      }

      if (!data?.success) {
        console.log("Unable to fetch shop details");
        return;
      }
      setShop(data.shop);
    }

    getShop();
    getOrders();
  }, []);

  /*
   * Fetch files whenever selected order changes
   */
  useEffect(() => {
    if (!selectedOrder?._id) {
      setFiles([]);
      return;
    }

    async function getFilesByOrder() {
      setFilesLoading(true);
      setFiles([]);
      setSelectedFile(null);
      if (!selectedOrder?._id) return;
      const [data, err] = await safeAsync(fetchFn<FileRes>(`/shopkeeper/orders/${selectedOrder._id}/files`));

      if (err) {
        console.log("Unable to fetch order files", err);
        setFilesLoading(false);
        return;
      }

      if (!data?.success) {
        console.log("Unable to fetch order files");
        setFilesLoading(false);
        return;
      }

      setFiles(data.files);
      setFilesLoading(false);
    }

    getFilesByOrder();
  }, [selectedOrder]);

  //order details helper
  const getFileOrderDetails = (fileId: string) => {
    return selectedOrder?.files.find((orderFile) => {
      const orderFileId = typeof orderFile.file === "string" && orderFile.file;

      return orderFileId.toString() === fileId.toString();
    });
  };
  /*
   * Search
   */
  const activeOrders = orders.filter((order) => {
    const status = order.status?.toLowerCase() || "";

    return ["pending", "accepted", "processing"].includes(status);
  });

  const completedOrderList = orders.filter((order) => order.status?.toLowerCase() === "completed");

  const ordersForCurrentTab = orderTab === "active" ? activeOrders : completedOrderList;

  const filteredOrders: Order[] = ordersForCurrentTab.filter((order) => {
    const query = searchQuery.toLowerCase().trim();

    if (!query) return true;

    const customerName = order.customer.name || "";
    const customerId = order._id.slice(-4) || "";

    return customerName.toLowerCase().includes(query) || customerId.toLowerCase().includes(query);
  });

  useEffect(() => {
    setSelectedOrder((prevSelected) => {
      const stillExists = filteredOrders.some((order) => order._id === prevSelected?._id);

      if (stillExists) return prevSelected;

      return filteredOrders[0] ?? null;
    });
  }, [filteredOrders]);
  /*
   * Open PDF
   */
  const handleViewFile = (file: any) => {
    setSelectedFile(file);
  };

  const selectedFileSettings = selectedFile ? getFileOrderDetails(selectedFile._id)?.printSettings : undefined;

  const pendingOrders = orders.filter((order) => order.status === "Pending" || order.status === "Printing").length;

  const completedOrders = orders.filter((order) => order.status === "Completed").length;

  return (
    <div className="h-[calc(100vh-60px)] overflow-hidden bg-[#f6f8fb]">
      <audio ref={orderSoundRef} src="/sounds/new-order.mp3" preload="auto" />
      <main className="mx-auto flex h-full max-w-375 flex-col px-5 py-2 lg:px-6">
        {/* =====================================================
            COMPACT PAGE TOOLBAR
        ===================================================== */}

        <div className="mb-3 flex shrink-0 items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-semibold tracking-tight text-slate-900">Orders</h1>

              <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
                {shop?.shopName || "Your Shop"}
              </span>
            </div>

            <p className="mt-0.5 text-xs text-slate-500">Review and manage incoming print orders</p>
          </div>

          <div className="hidden items-center gap-5 text-xs sm:flex">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-amber-400" />
              <span className="text-slate-500">Pending</span>
              <span className="font-semibold text-slate-800">{pendingOrders}</span>
            </div>

            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <span className="text-slate-500">Completed</span>
              <span className="font-semibold text-slate-800">{completedOrders}</span>
            </div>

            <div className="flex items-center gap-2">
              <Package size={14} className="text-slate-400" />
              <span className="text-slate-500">Total</span>
              <span className="font-semibold text-slate-800">{orders.length}</span>
            </div>
          </div>
          <div className="flex w-65 justify-around">
            <button
              type="button"
              onClick={enableNotificationSound}
              className={`hover:cursor-pointer flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                soundEnabled
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-slate-200 bg-white text-slate-600 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
              }`}
            >
              <span className={`h-2 w-2 rounded-full ${soundEnabled ? "bg-emerald-500" : "bg-slate-400"}`} />
              {soundEnabled ? "Sound enabled" : "Enable order sound"}
            </button>
            <button
              type="button"
              onClick={() => setSeeQr(true)}
              className="hover:cursor-pointer group inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-gradient-to-r from-blue-50 to-sky-50 px-4 py-2.5 text-xs font-semibold text-[#1557A6] shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-300 hover:from-blue-100 hover:to-sky-100 hover:shadow-md active:translate-y-0"
            >
              <QrCode size={16} className="transition-transform duration-200 group-hover:scale-110" />
              View QR
            </button>
          </div>
        </div>

        {/* =====================================================
            MAIN WORKSPACE
        ===================================================== */}

        <section className="flex min-h-0 flex-1 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          {/* ===================================================
              LEFT — ORDER LIST
          =================================================== */}

          <aside className="flex w-[285px] shrink-0 flex-col border-r border-slate-200 bg-white">
            {/* Search */}

            <div className="shrink-0 border-b border-slate-200 p-3">
              <div className="relative">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />

                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by ID or Name.."
                  className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100"
                />
              </div>
            </div>

            {/* Order list header */}
            <div className="grid grid-cols-2 gap-2 border-b border-slate-200 p-3">
              <button
                type="button"
                onClick={() => {
                  setOrderTab("active");
                  setSelectedOrder(completedOrderList[0]);
                }}
                className={`hover:cursor-pointer rounded-lg px-3 py-2 text-xs font-semibold transition ${
                  orderTab === "active" ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                Active Orders
                <span className="ml-2">{activeOrders.length}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setOrderTab("completed");
                  setSelectedOrder(completedOrderList[0]);
                }}
                className={`hover:cursor-pointer rounded-lg px-3 py-2 text-xs font-semibold transition ${
                  orderTab === "completed"
                    ? "bg-indigo-600 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                Completed
                <span className="ml-2">{completedOrderList.length}</span>
              </button>
            </div>

            <div className="flex shrink-0 items-center justify-between border-b border-slate-100 px-4 py-2.5">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Recent orders</span>

              <div className="flex items-center gap-2">
                <span className="text-[10px] font-medium text-slate-400">{filteredOrders.length} orders</span>

                <button
                  type="button"
                  onClick={getOrders}
                  disabled={ordersLoading}
                  aria-label="Refresh orders"
                  title="Refresh orders"
                  className="hover:cursor-pointer flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-indigo-50 hover:text-indigo-600 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <RefreshCw size={14} className={ordersLoading ? "animate-spin" : ""} />
                </button>
              </div>
            </div>

            {/* Orders */}

            <div className="min-h-0 flex-1 overflow-y-auto">
              {filteredOrders.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center px-5 text-center">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100">
                    <Package size={18} className="text-slate-400" />
                  </div>

                  <p className="mt-3 text-xs font-medium text-slate-700">No orders found</p>

                  <p className="mt-1 text-[11px] leading-4 text-slate-400">New customer orders will appear here.</p>
                </div>
              ) : (
                <div>
                  {filteredOrders.map((order) => {
                    const isSelected = selectedOrder?._id === order._id;

                    const isCompleted = order.status === "Completed";

                    const isCancelled = order.status === "Cancelled";

                    return (
                      <button
                        key={order._id}
                        type="button"
                        onClick={() => setSelectedOrder(order)}
                        className={`hover:cursor-pointer relative w-full border-b border-slate-100 px-4 py-3 text-left transition ${
                          isSelected ? "bg-indigo-50/70" : "hover:bg-slate-50"
                        }`}
                      >
                        {isSelected && <span className="absolute inset-y-0 left-0 w-0.5 bg-indigo-600" />}

                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span
                                className={`h-2 w-2 shrink-0 rounded-full ${
                                  isCompleted ? "bg-emerald-500" : isCancelled ? "bg-red-500" : "bg-amber-400"
                                }`}
                              />

                              <p className="truncate text-xs font-semibold text-slate-900">
                                {typeof order?.customer === "object" && order.customer !== null
                                  ? order.customer.name || "Customer"
                                  : "Customer"}
                              </p>
                            </div>

                            <p className="mt-1.5 text-[10px] text-slate-400">#{order._id?.slice(-4).toUpperCase()}</p>

                            <div className="mt-2 flex items-center gap-2">
                              <span className="text-[10px] capitalize text-slate-500">{order.status || "pending"}</span>

                              <span className="text-slate-300">•</span>

                              <span className="text-[10px] text-slate-500">₹{order.totalPrice || 0}</span>

                              {order.otp && (
                                <span className="ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-bold tracking-wider text-blue-800 shadow-sm">
                                  <KeyRound size={14} className="text-blue-600" />
                                  OTP: {order.otp}
                                </span>
                              )}
                            </div>
                          </div>

                          <ChevronRight
                            size={15}
                            className={`mt-1 shrink-0 ${isSelected ? "text-indigo-500" : "text-slate-300"}`}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </aside>

          {/* ===================================================
              CENTER — ORDER DETAILS
          =================================================== */}

          <div className="min-w-0 flex-1 bg-[#f8fafc]">
            {!selectedOrder ? (
              <div className="flex h-full flex-col items-center justify-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white ring-1 ring-slate-200">
                  <FileText size={20} className="text-slate-400" />
                </div>

                <h3 className="mt-4 text-sm font-semibold text-slate-800">Select an order</h3>

                <p className="mt-1 text-xs text-slate-500">Choose an order from the list to view its details.</p>
              </div>
            ) : (
              <div className="flex h-full min-h-0 flex-col">
                {/* Order heading */}
                <div className="shrink-0 border-b border-slate-200 bg-white px-4 py-4 sm:px-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    {/* Customer and order details */}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-indigo-100 bg-indigo-50 text-indigo-600">
                          <UserRound size={17} />
                        </div>

                        <h2 className="truncate text-base font-bold text-slate-900">
                          {typeof selectedOrder.customer === "object" ? selectedOrder.customer?.name : "Customer Order"}
                        </h2>

                        <span
                          className={`rounded-md px-2 py-1 text-[10px] font-semibold capitalize ${getStatusStyle(
                            selectedOrder.status || "Pending",
                          )}`}
                        >
                          {selectedOrder.status || "Pending"}
                        </span>
                      </div>

                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-slate-600">
                        <span className="inline-flex font-bold items-center">
                          <Hash size={12} className="text-slate-400" />
                          {selectedOrder._id.slice(-4).toUpperCase()}
                        </span>

                        {typeof selectedOrder.customer === "object" && selectedOrder.customer?.mobile && (
                          <span className="inline-flex items-center gap-1">
                            <Phone size={12} className="text-slate-400" />
                            {selectedOrder.customer.mobile}
                          </span>
                        )}

                        <span className="inline-flex items-center gap-1">
                          <CalendarDays size={12} className="text-slate-400" />
                          {selectedOrder.createdAt
                            ? new Date(selectedOrder.createdAt).toLocaleDateString("en-IN", {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                              })
                            : "N/A"}
                        </span>
                      </div>
                    </div>

                    {/* Right-side order overview */}
                    <div className="flex shrink-0 items-center gap-2 sm:gap-3">
                      <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-center">
                        <div className="flex items-center justify-center gap-1 text-slate-400">
                          <Files size={12} />
                          <span className="text-[9px] font-semibold uppercase tracking-wide">Files</span>
                        </div>
                        <p className="mt-0.5 text-sm font-bold tabular-nums text-slate-800">
                          {selectedOrder.files?.length ?? files.length}
                        </p>
                      </div>

                      <div className="rounded-lg border border-indigo-100 bg-indigo-50/60 px-3 py-2 text-center">
                        <div className="flex items-center justify-center gap-1 text-indigo-500">
                          <IndianRupee size={12} />
                          <span className="text-[9px] font-semibold uppercase tracking-wide">Total</span>
                        </div>
                        <p className="mt-0.5 text-sm font-bold tabular-nums text-indigo-700">
                          ₹{selectedOrder.totalPrice.toFixed(2)}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Documents */}
                <div className="min-h-0 flex-1 overflow-y-auto p-5">
                  <div className="mb-3 flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">Documents</h3>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        Review documents and their individual print settings.
                      </p>
                    </div>

                    <span className="rounded-md bg-white px-2.5 py-1 text-[10px] font-medium text-slate-500 ring-1 ring-slate-200">
                      {files.length} {files.length === 1 ? "document" : "documents"}
                    </span>
                  </div>

                  {filesLoading ? (
                    <div className="flex h-40 flex-col items-center justify-center rounded-xl border border-slate-200 bg-white">
                      <div className="h-6 w-6 animate-spin rounded-full border-2 border-slate-200 border-t-indigo-600" />
                      <p className="mt-3 text-xs text-slate-500">Loading documents...</p>
                    </div>
                  ) : files.length === 0 ? (
                    <div className="flex h-40 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white">
                      <FileText size={20} className="text-slate-400" />
                      <p className="mt-2 text-xs text-slate-500">No documents attached.</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {files.map((file, index) => {
                        const orderFile = getFileOrderDetails(file._id);
                        const settings = orderFile?.printSettings;

                        return (
                          <div
                            key={file._id || index}
                            className="rounded-xl border border-slate-200 bg-white p-3 transition hover:border-indigo-200 hover:shadow-sm"
                          >
                            {/* File information */}
                            <div className="flex items-center justify-between gap-3">
                              <div className="flex min-w-0 items-center gap-3">
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600">
                                  <FileText size={17} />
                                </div>

                                <div className="min-w-0">
                                  <p className="truncate text-xs font-semibold text-slate-800">
                                    {file.originalName || `Document ${index + 1}`}
                                  </p>

                                  <div className="mt-1 flex items-center gap-2 text-[10px] text-slate-400">
                                    <span>{file.pages || 0} pages</span>

                                    {file.fileSize && (
                                      <>
                                        <span>•</span>
                                        <span>{(file.fileSize / 1024 / 1024).toFixed(2)} MB</span>
                                      </>
                                    )}
                                  </div>
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() => handleViewFile(file)}
                                className="flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] font-semibold text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
                              >
                                <FileText size={14} />
                                View
                              </button>
                            </div>

                            {/* Individual print settings */}
                            {settings ? (
                              <div className="mt-3 flex flex-wrap gap-1.5 border-t border-slate-100 pt-3">
                                <span className="inline-flex items-center gap-1 rounded-md bg-slate-50 px-2 py-1 text-[10px] font-medium text-slate-600">
                                  <Copy size={11} />
                                  {settings.copies} {settings.copies === 1 ? "Copy" : "Copies"}
                                </span>

                                <span className="rounded-md bg-slate-50 px-2 py-1 text-[10px] font-medium capitalize text-slate-600">
                                  {settings.colorMode.replace("_", " ")}
                                </span>

                                <span className="rounded-md bg-slate-50 px-2 py-1 text-[10px] font-medium text-slate-600">
                                  {settings.pageSize}
                                </span>

                                <span className="rounded-md bg-slate-50 px-2 py-1 text-[10px] font-medium text-slate-600">
                                  {settings.printSide === "single" ? "Single-sided" : "Double-sided"}
                                </span>
                              </div>
                            ) : (
                              <p className="mt-3 border-t border-slate-100 pt-2 text-[10px] text-amber-600">
                                Print settings unavailable for this document.
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* ===================================================
              RIGHT — ORDER SUMMARY
          =================================================== */}

          {selectedOrder && (
            <aside className="hidden w-65 shrink-0 flex-col overflow-y-auto border-l border-slate-200 bg-white xl:flex">
              {/* Summary */}

              {/* Order summary */}
              <div className="border-b border-slate-200 p-4">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Order summary</p>

                <div className="mt-3 flex items-end justify-between">
                  <div>
                    <p className="text-[11px] text-slate-500">Total amount</p>
                    <p className="mt-0.5 text-2xl font-bold tracking-tight text-slate-900">
                      ₹{selectedOrder.totalPrice || 0}
                    </p>
                  </div>

                  <span
                    className={`rounded-md px-2 py-1 text-[10px] font-semibold capitalize ${getStatusStyle(
                      selectedOrder.status || "Pending",
                    )}`}
                  >
                    {selectedOrder.status || "Pending"}
                  </span>
                </div>

                {/* Order ID */}
                <p className="mt-3 text-[10px] font-medium text-slate-400">
                  Order ID: #{selectedOrder._id?.slice(-4).toUpperCase()}
                </p>
              </div>

              {/* Order information */}
              <div className="border-b border-slate-200 p-4">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Order information</p>

                <div className="mt-3 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-500">Date</span>
                    <span className="text-xs font-semibold text-slate-800">
                      {selectedOrder.createdAt
                        ? new Date(selectedOrder.createdAt).toLocaleDateString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })
                        : "N/A"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-500">Time</span>
                    <span className="text-xs font-semibold text-slate-800">
                      {selectedOrder.createdAt
                        ? new Date(selectedOrder.createdAt).toLocaleTimeString("en-IN", {
                            hour: "2-digit",
                            minute: "2-digit",
                            hour12: true,
                          })
                        : "N/A"}
                    </span>
                  </div>
                  {/* 
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-500">Delivery</span>
                    <span className="text-xs font-semibold capitalize text-slate-800">
                      {selectedOrder.deliveryType || "N/A"}
                    </span>
                  </div> */}

                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-500">Payment</span>
                    <span
                      className={`rounded-md px-2 py-1 text-[10px] font-bold capitalize ${
                        selectedOrder.paymentStatus?.toLowerCase() === "paid"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {selectedOrder.paymentStatus || "Pending"}
                    </span>
                  </div>
                </div>

                {/* OTP */}
                {selectedOrder.otp && (
                  <div className="mt-4 rounded-xl border border-blue-100 bg-blue-50 p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-blue-500">Customer pickup OTP</p>
                    <p className="mt-1 text-xl font-bold tracking-[0.2em] text-blue-800">{selectedOrder.otp}</p>
                    <p className="mt-1 text-[10px] text-blue-600">Verify this code before handing over the order.</p>
                  </div>
                )}

                {/* Order actions */}
                <div className="mt-4 border-t border-slate-200 pt-4">
                  {selectedOrder.status?.toLowerCase() === "pending" ? (
                    <div className="space-y-2">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Order actions</p>

                      <button
                        type="button"
                        onClick={() => handleOrderAction("completing")}
                        disabled={orderAction !== null}
                        className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {orderAction === "completing" ? (
                          <>
                            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                            Completing...
                          </>
                        ) : (
                          <>
                            <CheckCircle2 size={16} />
                            Mark Complete
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOrderAction("rejecting")}
                        disabled={orderAction !== null}
                        className="flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-red-200 bg-white px-4 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {orderAction === "rejecting" ? (
                          <>
                            <span className="h-4 w-4 animate-spin rounded-full border-2 border-red-200 border-t-red-600" />
                            Rejecting...
                          </>
                        ) : (
                          <>
                            <XCircle size={16} />
                            Reject Order
                          </>
                        )}
                      </button>
                    </div>
                  ) : selectedOrder.status?.toLowerCase() === "completed" ? (
                    <div className="flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2.5">
                      <CheckCircle2 size={16} className="text-blue-600" />
                      <span className="text-xs font-semibold text-blue-700">Order Completed</span>
                    </div>
                  ) : selectedOrder.status?.toLowerCase() === "rejected" ? (
                    <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5">
                      <XCircle size={16} className="text-red-600" />
                      <span className="text-xs font-semibold text-red-700">Order Rejected</span>
                    </div>
                  ) : null}
                </div>
              </div>

              {/* Customer */}
              <div className="border-b border-slate-200 p-4">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Customer</p>

                <p className="mt-2 truncate text-xs font-bold text-slate-800">
                  {typeof selectedOrder.customer === "object" && selectedOrder.customer !== null
                    ? selectedOrder.customer.name || "Customer"
                    : "Customer"}
                </p>

                {typeof selectedOrder.customer === "object" && selectedOrder.customer?.email && (
                  <p className="mt-1 truncate text-[11px] text-slate-500">
                    <span className="flex items-center gap-1">
                      <Mail size={12} />
                      {selectedOrder.customer.email}
                    </span>
                  </p>
                )}

                {typeof selectedOrder.customer === "object" && selectedOrder.customer?.mobile && (
                  <p className="mt-1 truncate text-[11px] text-slate-500">
                    <span className="flex items-center gap-1">
                      <Phone size={12} />
                      {selectedOrder.customer.mobile}
                    </span>
                  </p>
                )}
              </div>
            </aside>
          )}
        </section>
      </main>

      {/* =========================================================
          QR Code Viewer
      ========================================================= */}

      {seeQr && (
        <div className="fixed inset-0 z-100 flex items-center justify-center overflow-y-auto bg-black/50 px-4 py-6">
          <div className="relative my-auto max-h-[calc(100vh-48px)] w-full max-w-3xl overflow-y-auto rounded-2xl">
            <button
              onClick={() => setSeeQr(false)}
              className="hover:cursor-pointer absolute right-3 top-3 z-10 rounded-lg bg-white p-2 text-slate-600 shadow"
            >
              <X size={18} />
            </button>

            <PrinterlyQRCard
              targetUrl={`https://printerly.in/customer/shop/${shop?._id}`}
              subtitle={`Scan to Print at ${shop?.shopName}`}
            />
          </div>
        </div>
      )}

      {/* =========================================================
          PDF VIEWER
      ========================================================= */}

      {selectedFile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="flex h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-5 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600">
                  <FileText size={17} />
                </div>

                <div className="min-w-0">
                  <h3 className="truncate text-sm font-semibold text-slate-900">{selectedFile.originalName}</h3>

                  <p className="mt-0.5 text-[11px] text-slate-500">{selectedFile.pages || 0} pages</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50/80 px-3 py-2.5 shadow-sm">
                <span className="mr-1 text-[10px] font-bold uppercase tracking-wider text-blue-700">
                  Print Settings
                </span>

                {selectedFileSettings ? (
                  [
                    {
                      icon: <Copy size={14} />,
                      label: `${selectedFileSettings.copies} ${selectedFileSettings.copies === 1 ? "Copy" : "Copies"}`,
                    },
                    {
                      icon: <FileText size={14} />,
                      label: selectedFileSettings.printSide === "single" ? "Single-sided" : "Double-sided",
                    },
                    {
                      icon: null,
                      label: selectedFileSettings.pageSize,
                    },
                    {
                      icon: null,
                      label: selectedFileSettings.colorMode,
                    },
                  ].map((setting, index) => (
                    <span
                      key={index}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-bold shadow-sm ${
                        setting.label === "color"
                          ? "border-blue-300 bg-blue-600 text-white"
                          : "border-blue-100 bg-white text-slate-800"
                      }`}
                    >
                      {setting.icon}
                      {String(setting.label)
                        .replace(/_/g, " ")
                        .replace(/\b\w/g, (char) => char.toUpperCase())}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-amber-700">Print settings unavailable</span>
                )}
              </div>

              <button
                type="button"
                onClick={() => setSelectedFile(null)}
                className="hover:cursor-pointer rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={19} />
              </button>
            </div>

            <div className="min-h-0 flex-1 bg-slate-100 p-3">
              {loadingPdf ? (
                <div className="flex h-full min-h-80 w-full flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-6 text-center">
                  <LoaderCircle className="mb-4 h-9 w-9 animate-spin text-blue-600" />

                  <h3 className="text-sm font-semibold text-slate-800">Preparing your document</h3>

                  <p className="mt-2 max-w-xs text-sm leading-relaxed text-slate-500">
                    Please wait while we securely load the PDF preview.
                  </p>
                </div>
              ) : pdfUrl ? (
                <iframe
                  src={pdfUrl}
                  title={selectedFile.originalName}
                  className="h-full w-full rounded-xl border border-slate-200 bg-white"
                />
              ) : (
                <div className="flex h-full min-h-80 w-full flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-6 text-center">
                  <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100">
                    <FileText className="h-7 w-7 text-slate-400" />
                  </div>

                  <h3 className="text-sm font-semibold text-slate-800">No document selected</h3>

                  <p className="mt-2 max-w-xs text-sm leading-relaxed text-slate-500">
                    Select a document from the order to preview it here.
                  </p>
                </div>
              )}
            </div>

            <div className="flex shrink-0 items-center justify-between border-t border-slate-200 px-5 py-3">
              <p className="hidden text-[11px] text-slate-400 sm:block">Securely streamed from Printerly</p>

              <div className="ml-auto flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedFile(null)}
                  className="hover:cursor-pointer rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-50"
                >
                  Close
                </button>

                <a
                  href={`${import.meta.env.VITE_API_BASE_URL}/api/shopkeeper/files/${selectedFile._id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
                >
                  <ExternalLink size={14} />
                  Open
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ShopkeeperDashboard;
