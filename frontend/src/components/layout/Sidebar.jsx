import { useState } from "react";
import { NavLink } from "react-router-dom";

const allTables = [
  "countries", "clients", "routes", "vessel_classes", "container_types",
  "ports", "terminals", "vessels", "crew_members", "voyages",
  "voyage_port_calls", "bookings", "bulk_cargo_details", "containers",
  "cargo_items", "invoices", "invoice_lines", "port_tariffs",
  "booking_legs", "vessel_telemetry"
];

const rolePermissions = {
  'role_admin': allTables,
  'role_logistics': ['vessels', 'voyages', 'routes', 'vessel_classes', 'vessel_telemetry', 'voyage_port_calls', 'container_types'],
  'role_sales': ['clients', 'bookings', 'invoices', 'invoice_lines', 'bulk_cargo_details', 'containers'],
  'role_port_agent': ['voyage_port_calls', 'ports', 'terminals', 'port_tariffs', 'vessels'],
  'role_analyst': []
};

const roles = [
  { id: 'role_admin', label: 'Администратор' },
  { id: 'role_logistics', label: 'Логист' },
  { id: 'role_sales', label: 'Отдел продаж' },
  { id: 'role_port_agent', label: 'Портовый агент' },
  { id: 'role_analyst', label: 'Аналитик' }
];

export default function Sidebar() {
  const [currentRole, setCurrentRole] = useState(localStorage.getItem('userRole') || 'role_admin');

  const handleRoleChange = (e) => {
    const newRole = e.target.value;
    setCurrentRole(newRole);
    localStorage.setItem('userRole', newRole);
    window.location.reload(); 
  };

  const allowedTables = rolePermissions[currentRole] || [];

  return (
    <div className="sidebar">
      <h2 className="logo">🚢 LOGISTICS</h2>

      <div className="role-selector-container">
        <label className="role-label">Режим доступа</label>
        <select 
          className="role-select"
          value={currentRole} 
          onChange={handleRoleChange}
        >
          {roles.map(r => <option key={r.id} value={r.id}>{r.label}</option>)}
        </select>
      </div>

      <NavLink to="/dashboard" className="nav-btn">📊 Dashboard</NavLink>
      
      {currentRole !== 'role_port_agent' && (
        <NavLink to="/analytics" className="nav-btn">📈 Analytics</NavLink>
      )}

      <hr className="divider" />

      <div style={{ overflowY: 'auto' }}>
        {allTables.map(t => allowedTables.includes(t) && (
          <NavLink 
            key={t} 
            to={`/table/${t}`} 
            className="nav-btn"
          >
            📂 {t.replace(/_/g, ' ')}
          </NavLink>
        ))}
      </div>
    </div>
  );
}