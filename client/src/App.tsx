import { Navigate, Route, Routes } from "react-router";
import ApplicationDetailPage from "./ApplicationDetailPage";
import ApplicationsPage from "./ApplicationsPage";
import Layout from "./Layout";
import NotFoundPage from "./NotFoundPage";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Navigate to="/applications" replace />} />
        <Route path="/applications" element={<ApplicationsPage />} />
        <Route path="/applications/:id" element={<ApplicationDetailPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}