"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

const NAV_START_EVENT = "sportzone:navigation-start";

/**
 * Gọi hàm này nếu muốn chủ động bật thanh tiến trình trước các thao tác router.push() lập trình.
 */
export function startNavigationProgress() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(NAV_START_EVENT));
  }
}

function NavigationProgressInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const searchString = searchParams.toString();

  const [visible, setVisible] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);

  const isNavigatingRef = useRef<boolean>(false);
  const trickleTimerRef = useRef<number | null>(null);
  const hideTimerRef = useRef<number | null>(null);
  const safetyTimerRef = useRef<number | null>(null);

  const clearAllTimers = useCallback(() => {
    if (trickleTimerRef.current !== null) {
      window.clearInterval(trickleTimerRef.current);
      trickleTimerRef.current = null;
    }
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
    if (safetyTimerRef.current !== null) {
      window.clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
  }, []);

  const finish = useCallback(() => {
    if (!isNavigatingRef.current) return;
    isNavigatingRef.current = false;
    clearAllTimers();

    setProgress(100);
    hideTimerRef.current = window.setTimeout(() => {
      setVisible(false);
      hideTimerRef.current = window.setTimeout(() => {
        setProgress(0);
      }, 220);
    }, 220);
  }, [clearAllTimers]);

  const start = useCallback(() => {
    clearAllTimers();
    isNavigatingRef.current = true;
    setVisible(true);
    setProgress((prev) => (prev > 18 && prev < 90 ? prev : 18));

    // Tăng dần mượt mà lên tối đa ~90% trong lúc chờ trang mới phản hồi
    trickleTimerRef.current = window.setInterval(() => {
      setProgress((prev) => {
        if (prev >= 90) return prev;
        if (prev < 45) return prev + 11;
        if (prev < 70) return prev + 5;
        return prev + 1.5;
      });
    }, 240);

    // Tự động hoàn tất sau 12 giây nếu điều hướng bị hủy giữa chừng
    safetyTimerRef.current = window.setTimeout(() => {
      finish();
    }, 12000);
  }, [clearAllTimers, finish]);

  // Hoàn tất thanh tiến trình ngay khi URL (pathname hoặc query string) đã chuyển sang trang mới
  useEffect(() => {
    finish();
  }, [pathname, searchString, finish]);

  // Lắng nghe click vào liên kết nội bộ (<Link> / <a>), nút Back/Forward và sự kiện chủ động
  useEffect(() => {
    function handleDocumentClick(event: MouseEvent) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target as HTMLElement | null;
      const anchor = target?.closest("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;

      // Bỏ qua liên kết mở tab mới, tải tệp hoặc liên kết ngoài
      if (
        anchor.target === "_blank" ||
        anchor.hasAttribute("download") ||
        anchor.getAttribute("rel")?.includes("external")
      ) {
        return;
      }

      const rawHref = anchor.getAttribute("href");
      if (
        !rawHref ||
        rawHref.startsWith("#") ||
        rawHref.startsWith("mailto:") ||
        rawHref.startsWith("tel:") ||
        rawHref.startsWith("javascript:")
      ) {
        return;
      }

      try {
        const nextUrl = new URL(anchor.href, window.location.href);
        const currentUrl = new URL(window.location.href);

        if (nextUrl.origin !== currentUrl.origin) {
          return;
        }

        // Bỏ qua nếu bấm vào chính đường dẫn hiện tại (chỉ khác #hash hoặc giống hệt)
        if (
          nextUrl.pathname === currentUrl.pathname &&
          nextUrl.search === currentUrl.search
        ) {
          return;
        }

        start();
      } catch {
        // Bỏ qua URL không hợp lệ
      }
    }

    function handlePopState() {
      start();
    }

    function handleManualStart() {
      start();
    }

    document.addEventListener("click", handleDocumentClick, true);
    window.addEventListener("popstate", handlePopState);
    window.addEventListener(NAV_START_EVENT, handleManualStart);

    return () => {
      document.removeEventListener("click", handleDocumentClick, true);
      window.removeEventListener("popstate", handlePopState);
      window.removeEventListener(NAV_START_EVENT, handleManualStart);
      clearAllTimers();
    };
  }, [start, clearAllTimers]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-[9999] h-[3px] overflow-hidden"
      style={{
        opacity: visible ? 1 : 0,
        transition: "opacity 200ms ease-out",
      }}
    >
      <div
        className="h-full bg-gradient-to-r from-teal-400 via-primary to-emerald-400 shadow-[0_0_10px_rgba(13,148,136,0.65)]"
        style={{
          width: `${progress}%`,
          transition:
            progress === 0
              ? "none"
              : progress === 100
                ? "width 180ms ease-out"
                : "width 240ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      />
    </div>
  );
}

export function NavigationProgress() {
  return (
    <Suspense fallback={null}>
      <NavigationProgressInner />
    </Suspense>
  );
}
