import { useState } from "react";
import Sidebar from "./components/Sidebar";
import Dashboard from "./components/Dashboard";
import TableView from "./components/TableView";
import Analytics from "./components/Analytics";   // ✅ добавили

export default function App() {

  const [page, setPage] = useState("dashboard");

  return (
    <div className="layout">
      <Sidebar setPage={setPage} />

      <div className="content">
        {page === "dashboard" && <Dashboard />}
        {page === "analytics" && <Analytics />}
        {page !== "dashboard" && page !== "analytics" && (
          <TableView table={page} />
        )}
      </div>
    </div>
  );
}