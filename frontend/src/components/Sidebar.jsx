const tables = [
  "countries",
  "clients",
  "routes",
  "vessel_classes",
  "container_types",
  "ports",
  "terminals",
  "vessels",
  "crew_members",
  "voyages",
  "voyage_port_calls",
  "bookings",
  "bulk_cargo_details",
  "containers",
  "cargo_items",
  "invoices",
  "invoice_lines",
  "port_tariffs",
  "booking_legs",
  "vessel_telemetry"
];

export default function Sidebar({ setPage }) {

  return (
    <div className="sidebar">
      <h2 className="logo">
        🚢 LOGISTICS
      </h2>

      {/* Dashboard */}
      <button
        className="nav-btn"
        onClick={() => setPage("dashboard")}
      >
        📊 Dashboard
      </button>

      {/* Analytics */}
      <button
        className="nav-btn"
        onClick={() => setPage("analytics")}
      >
        📈 Analytics
      </button>

      <hr className="divider" />

      {/* Tables */}
      {tables.map(t => (
        <button
          key={t}
          className="nav-btn"
          onClick={() => setPage(t)}
        >
          📂 {t}
        </button>
      ))}
    </div>
  );
}