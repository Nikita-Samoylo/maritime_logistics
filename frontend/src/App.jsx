import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Layout from "./components/layout/Layout";
import Dashboard from "./components/pages/Dashboard";
import Analytics from "./components/pages/Analytics";
import TableView from "./components/pages/TableView";

export default function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          {/* Перенаправление с главной на дашборд */}
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/analytics" element={<Analytics />} />
          
          {/* Динамический путь для всех таблиц */}
          <Route path="/table/:tableName" element={<TableView />} />
          
          {/* Обработка несуществующих путей */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}