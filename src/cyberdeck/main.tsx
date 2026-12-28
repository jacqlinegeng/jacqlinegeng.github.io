import { createRoot } from "react-dom/client";
import Page from "./Page";
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/lora/wght-italic.css";
import "@fontsource/space-mono/latin-400.css";
import "./deck.css";
import "./screen.css";

createRoot(document.getElementById("root")!).render(<Page />);
