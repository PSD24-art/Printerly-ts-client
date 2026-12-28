import React, { useRef, useState } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { toBlob } from "html-to-image";
import { Download, CheckCircle2 } from "lucide-react";

interface PrinterlyQRCardProps {
  targetUrl: string;
  shopName?: string;
  subtitle?: string;
}

export const PrinterlyQRCard: React.FC<PrinterlyQRCardProps> = ({
  targetUrl,
  shopName = "Your Print Shop",
  subtitle = "Scan to upload & print",
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const [downloading, setDownloading] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const [downloadError, setDownloadError] = useState(false);

  const handleDownload = async () => {
    const card = cardRef.current;

    if (!card || downloading) return;

    try {
      setDownloading(true);
      setDownloaded(false);
      setDownloadError(false);

      // Wait for fonts and poster images to finish loading.
      await document.fonts.ready;

      const images = Array.from(card.querySelectorAll("img"));
      await Promise.all(
        images.map((img) =>
          img.decode().catch((error) => {
            console.warn("Image could not be decoded:", img.src, error);
          }),
        ),
      );

      const blob = await toBlob(card, {
        cacheBust: true,
        pixelRatio: 3,
        backgroundColor: "#1557A6",
      });

      if (!blob) {
        throw new Error("Could not generate poster image.");
      }

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = `${shopName.replace(/[^a-z0-9]/gi, "-")}-Printerly-QR.png`;

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // Give the browser time to start downloading before revoking.
      setTimeout(() => URL.revokeObjectURL(url), 1000);

      setDownloaded(true);
      setTimeout(() => setDownloaded(false), 3000);
    } catch (error) {
      console.error("Failed to download QR poster:", error);
      setDownloadError(true);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <section className="w-full rounded-2xl bg-white p-4 sm:p-6">
      {/* Poster */}
      <div className="flex justify-center">
        <div
          ref={cardRef}
          className="relative w-full max-w-[380px] overflow-hidden rounded-[26px] bg-gradient-to-br from-[#102A43] via-[#1557A6] to-[#2389D8] px-6 py-8 text-center text-white shadow-xl sm:px-8"
        >
          {/* Decorative background */}
          <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full border-[28px] border-sky-200/[0.10]" />
          <div className="pointer-events-none absolute -bottom-20 -left-16 h-52 w-52 rounded-full bg-sky-300/[0.08]" />

          {/* Branding */}
          <div className="relative z-10">
            <div className="flex items-center justify-center gap-2">
              <img src="/PrinterlyLogo.png" alt="Printerly logo" className="h-10 w-10 rounded-xl object-contain" />

              <span className="text-3xl font-extrabold tracking-tight">Printerly</span>
            </div>

            <h3 className="mt-7 text-[26px] font-extrabold leading-tight tracking-tight">
              Your Prints.
              <br />
              Just a Scan Away.
            </h3>

            <p className="mt-2 text-sm font-medium text-sky-100">{subtitle}</p>
          </div>

          {/* QR Code */}
          <div className="relative z-10 mx-auto mt-7 inline-flex rounded-2xl bg-white p-4 shadow-xl">
            <QRCodeCanvas
              value={targetUrl}
              size={220}
              bgColor="#ffffff"
              fgColor="#102A43"
              level="H"
              includeMargin
              imageSettings={{
                src: "/printerlyCircle.png",
                height: 42,
                width: 42,
                excavate: true,
              }}
            />
          </div>

          {/* Shop identity */}
          <div className="relative z-10 mt-6">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-sky-200">Scan & order from</p>

            <p className="mt-1.5 break-words text-xl font-bold">{shopName}</p>
          </div>

          {/* Footer */}
          <div className="relative z-10 mt-6 border-t border-white/20 pt-4">
            <p className="text-xs font-semibold tracking-widest text-white/90">PRINTERLY.IN</p>
          </div>
        </div>
      </div>

      {/* Download */}
      <div className="mx-auto mt-6 max-w-[380px]">
        <button
          type="button"
          onClick={handleDownload}
          disabled={downloading}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1557A6] px-5 py-3.5 text-sm font-semibold text-white shadow-md shadow-blue-900/10 transition hover:-translate-y-0.5 hover:bg-[#102A43] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {downloading ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              Preparing poster...
            </>
          ) : downloaded ? (
            <>
              <CheckCircle2 size={18} />
              Downloaded successfully
            </>
          ) : (
            <>
              <Download size={18} />
              Download QR Poster
            </>
          )}
        </button>

        {downloadError && <p className="mt-2 text-center text-xs text-red-500">Download failed. Please try again.</p>}

        <p className="mt-2.5 text-center text-[11px] text-slate-400">High-resolution PNG · Free to download</p>
      </div>
    </section>
  );
};
