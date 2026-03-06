import "@/App.css";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { SiteShell } from "@/components/SiteShell";
import HomePage from "@/pages/HomePage";
import MeasurementPage from "@/pages/MeasurementPage";
import DashboardPage from "@/pages/DashboardPage";

function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-background text-foreground">
        <Routes>
          <Route element={<SiteShell />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/measure" element={<MeasurementPage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
          </Route>
        </Routes>
        <Toaster richColors position="top-right" />
      </div>
    </BrowserRouter>
  );
}

export default App;