import { Navigate, Route, Routes } from "react-router";
import ApplicationDetailPage from "./ApplicationDetailPage";
import ApplicationsPage from "./ApplicationsPage";
import Layout from "./Layout";
import NotFoundPage from "./NotFoundPage";
import NewApplicationPage from "./NewApplicationPage";
import EditApplicationPage from "./EditApplicationPage";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Navigate to="/applications" replace />} />
        <Route path="/applications" element={<ApplicationsPage />} />
        <Route path="/applications/new" element={<NewApplicationPage />} />
        <Route path="/applications/:id" element={<ApplicationDetailPage />} />
        <Route path="/applications/:id" element={<ApplicationDetailPage />} />
        <Route path="*" element={<NotFoundPage />} />
        <Route path="/applications/:id/edit" element={<EditApplicationPage />} />
      </Route>
    </Routes>
  );
}