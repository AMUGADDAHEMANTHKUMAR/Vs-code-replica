import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { bootWebContainer } from "./runtime/webcontainer";

// Boot WebContainer early — fire and forget, errors are logged internally
bootWebContainer();

createRoot(document.getElementById("root")!).render(<App />);
