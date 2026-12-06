import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import "./lib/i18n";
import { registerChunkReload } from "./lib/chunk-reload";

// 배포 직후 화면 파일을 불러오지 못하면 한 번 자동으로 새로고침한다
registerChunkReload();

createRoot(document.getElementById("root")!).render(<App />);
