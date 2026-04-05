"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Camera, CameraOff } from "lucide-react";

type Props = {
  onScan: (code: string) => void;
};

export function BarcodeScanner({ onScan }: Props) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scannerRef = useRef<HTMLDivElement>(null);
  const html5QrCodeRef = useRef<InstanceType<typeof import("html5-qrcode").Html5Qrcode> | null>(null);

  useEffect(() => {
    if (!open) return;

    let mounted = true;

    const startScanner = async () => {
      try {
        const { Html5Qrcode } = await import("html5-qrcode");

        if (!mounted || !scannerRef.current) return;

        const scannerId = "barcode-scanner-region";
        // Ensure the container has the expected id
        scannerRef.current.id = scannerId;

        const scanner = new Html5Qrcode(scannerId);
        html5QrCodeRef.current = scanner;

        await scanner.start(
          { facingMode: "environment" },
          {
            fps: 10,
            qrbox: { width: 280, height: 120 },
            aspectRatio: 2.0,
          },
          (decodedText) => {
            onScan(decodedText.trim());
            setOpen(false);
          },
          () => {
            // ignore scan failures (continuous scanning)
          }
        );
      } catch (err) {
        if (mounted) {
          if (err instanceof Error && err.message.includes("Permission")) {
            setError("Không có quyền truy cập camera. Vui lòng cho phép trong cài đặt trình duyệt.");
          } else {
            setError("Không thể mở camera. Hãy thử nhập SKU bằng tay.");
          }
        }
      }
    };

    startScanner();

    return () => {
      mounted = false;
      if (html5QrCodeRef.current) {
        html5QrCodeRef.current.stop().catch(() => {});
        html5QrCodeRef.current = null;
      }
    };
  }, [open, onScan]);

  // Cleanup on dialog close
  useEffect(() => {
    if (!open && html5QrCodeRef.current) {
      html5QrCodeRef.current.stop().catch(() => {});
      html5QrCodeRef.current = null;
      setError(null);
    }
  }, [open]);

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="h-8 w-8 shrink-0"
        title="Quét barcode"
        onClick={() => setOpen(true)}
      >
        <Camera className="h-4 w-4" />
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Quét barcode / QR</DialogTitle>
          </DialogHeader>
          {error ? (
            <div className="text-center py-8 space-y-3">
              <CameraOff className="h-10 w-10 mx-auto text-muted-foreground" />
              <p className="text-sm text-destructive">{error}</p>
              <Button variant="outline" onClick={() => setOpen(false)}>
                Đóng
              </Button>
            </div>
          ) : (
            <div className="space-y-2">
              <div
                ref={scannerRef}
                className="w-full rounded-md overflow-hidden bg-black"
                style={{ minHeight: 200 }}
              />
              <p className="text-xs text-muted-foreground text-center">
                Hướng camera vào barcode/QR code
              </p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
