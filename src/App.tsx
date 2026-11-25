import { AboutWindow } from "./components/AboutWindow";
import { useConversionRunner } from "./hooks/useConversionRunner";
import "./App.css";

export function App() {
  const isAbout =
    new URLSearchParams(window.location.search).get("view") === "about";

  useConversionRunner(!isAbout);

  return isAbout ? <AboutWindow /> : null;
}

export default App;
