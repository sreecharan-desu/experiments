"use client";

import { useEffect } from "react";

/**
 * Last-resort boundary for failures in the root layout itself. It replaces the
 * whole document, so it cannot rely on the app's fonts, theme or components.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#f4f1c2",
          fontFamily: "ui-sans-serif, system-ui, sans-serif",
          padding: "1.5rem",
          color: "#171717",
        }}
      >
        <div style={{ maxWidth: "32rem", width: "100%", textAlign: "center" }}>
          <p
            style={{
              margin: 0,
              fontSize: "0.7rem",
              fontWeight: 500,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              color: "#5a5628",
            }}
          >
            Interrupted
          </p>
          <h1
            style={{
              margin: "0.75rem 0 0",
              fontSize: "2.25rem",
              fontWeight: 500,
              letterSpacing: "-0.03em",
              lineHeight: 1.1,
            }}
          >
            Vinirji Chess could not start.
          </h1>
          <p style={{ marginTop: "1rem", color: "#5a5628", fontSize: "0.95rem", lineHeight: 1.55 }}>
            Something went wrong while loading the app. Reload the page to try again.
          </p>
          {error.digest ? (
            <p style={{ marginTop: "0.75rem", color: "#7a7540", fontSize: "0.7rem", fontFamily: "ui-monospace, monospace" }}>
              Reference {error.digest}
            </p>
          ) : null}
          <button
            onClick={reset}
            style={{
              marginTop: "1.75rem",
              padding: "0.8rem 1.4rem",
              backgroundColor: "#d9d10b",
              color: "#171717",
              border: "none",
              borderRadius: "7px",
              fontWeight: 500,
              fontSize: "0.95rem",
              cursor: "pointer",
            }}
          >
            Reload
          </button>
        </div>
      </body>
    </html>
  );
}
