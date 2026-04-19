import { BrowserRouter, Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import ObjectiveDetail from "./pages/ObjectiveDetail.jsx";

export default function App() {
  return (
    <BrowserRouter>
      <Navbar />
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/objectives/:id" element={<ObjectiveDetail />} />
      </Routes>
    </BrowserRouter>
  );
}
