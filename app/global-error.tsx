"use client";

export default function GlobalError() {
  return (
    <html lang="en">
      <body style={{ fontFamily: "sans-serif", padding: "2rem", maxWidth: "36rem" }}>
        <h1>The deals could not be loaded</h1>
        <p>The app could not reach its database. Your saved shortlist is not affected. Reload the page in a minute.</p>
      </body>
    </html>
  );
}
