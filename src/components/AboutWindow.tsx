import { openUrl } from "@tauri-apps/plugin-opener";

const GITHUB_URL = "https://github.com/itshakemd";

export function AboutWindow() {
  return (
    <main className="about-shell">
      <img src="/shift.png" alt="Shift" className="about-logo" />
      <h1 className="about-title">Shift</h1>
      <span className="about-version">v0.1.0</span>
      <p className="about-bio">A private, local file conversion tool</p>
      <p className="about-author">
        Built by{" "}
        <a
          href={GITHUB_URL}
          className="about-link"
          onClick={(e) => {
            e.preventDefault();
            void openUrl(GITHUB_URL);
          }}
        >
          itshakemd
        </a>
      </p>
    </main>
  );
}
