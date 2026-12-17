import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ConvexProvider, ConvexReactClient } from "convex/react";
import "./styles/base.css";
import "./styles/layout.css";
import "./styles/home.css";
import "./styles/episode.css";
import "./styles/search.css";
import "./styles/pages.css";
import "./styles/games.css";
import "./styles/forms.css";
import App from "./App.tsx";

const convex = new ConvexReactClient(import.meta.env.VITE_CONVEX_URL as string);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ConvexProvider client={convex}>
      <App />
    </ConvexProvider>
  </StrictMode>,
);
