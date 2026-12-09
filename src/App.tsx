import { HashRouter as Router, Routes, Route } from "react-router-dom";
import Home from "@/pages/Home";
import { useVersionCheck } from "@/hooks/useVersionCheck";
import { RefreshCw } from "lucide-react";

function UpdateBanner() {
  const { hasUpdate, newVersion, refresh } = useVersionCheck();

  if (!hasUpdate) return null;

  return (
    <div className="fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 border border-teal bg-sheet px-4 py-2.5 text-sm text-ink shadow-paper2">
      <span>发现新版本 v{newVersion}</span>
      <button
        type="button"
        onClick={refresh}
        className="flex min-h-[32px] items-center gap-1 rounded-sm bg-teal px-3 text-xs font-semibold text-darkroom-950 transition hover:bg-teal-300"
      >
        <RefreshCw className="h-3 w-3" />
        立即更新
      </button>
    </div>
  );
}

export default function App() {
  return (
    <Router>
      <UpdateBanner />
      <Routes>
        <Route path="/" element={<Home />} />
      </Routes>
    </Router>
  );
}
