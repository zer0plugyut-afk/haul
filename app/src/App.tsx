import { Navigate, Route, Routes } from "react-router-dom";
import { Shell } from "./components/Shell";
import { Collateral } from "./pages/Collateral";
import { Create } from "./pages/Create";
import { Creator } from "./pages/Creator";
import { Creators } from "./pages/Creators";
import { Agent } from "./pages/Agent";
import { Docs } from "./pages/Docs";
import { Explore } from "./pages/Explore";
import { HaulPage } from "./pages/HaulPage";
import { Landing } from "./pages/Landing";
import { Portfolio } from "./pages/Portfolio";
import { Risks } from "./pages/Risks";
import { Terms } from "./pages/Terms";
import { Thesis } from "./pages/Thesis";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route element={<Shell />}>
        <Route path="/explore" element={<Explore />} />
        <Route path="/create" element={<Create />} />
        <Route path="/portfolio" element={<Portfolio />} />
        <Route path="/creators" element={<Creators />} />
        <Route path="/collateral" element={<Collateral />} />
        <Route path="/creators/:address" element={<Creator />} />
        <Route path="/h/:address" element={<HaulPage />} />
        <Route path="/thesis" element={<Thesis />} />
        <Route path="/agent" element={<Agent />} />
        <Route path="/docs" element={<Docs />} />
        <Route path="/risk" element={<Risks />} />
        <Route path="/terms" element={<Terms />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
