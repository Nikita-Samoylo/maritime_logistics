import { useEffect, useState } from "react";
import { api } from "../api";

export default function TableView({ table }) {

  const [data, setData] = useState([]);
  const [schema, setSchema] = useState([]);
  const [form, setForm] = useState({});
  const [editingId, setEditingId] = useState(null);

  const [search, setSearch] = useState("");
  const [sortColumn, setSortColumn] = useState("");
  const [sortOrder, setSortOrder] = useState("ASC");

  // ✅ Сброс фильтров при смене таблицы
  useEffect(() => {
    setSearch("");
    setSortColumn("");
    setSortOrder("ASC");
    setForm({});
    setEditingId(null);
    loadTable(true);
  }, [table]);

  const loadTable = async (reset = false) => {
    try {
      const queryParams = new URLSearchParams({
        search: reset ? "" : search,
        sort: reset ? "" : sortColumn,
        order: reset ? "ASC" : sortOrder
      });

      const [dataRes, schemaRes] = await Promise.all([
        api.get(`/tables/${table}?${queryParams}`),
        api.get(`/tables/schema/${table}`)
      ]);

      setData(dataRes.data);
      setSchema(schemaRes.data);

    } catch (err) {
      console.error(err);
    }
  };

  const handleSave = async () => {
    const idField = schema[0]?.column_name;

    if (editingId) {
      await api.put(`/tables/${table}/${idField}/${editingId}`, form);
    } else {
      await api.post(`/tables/${table}`, form);
    }

    setForm({});
    setEditingId(null);
    loadTable();
  };

  const handleDelete = async (id) => {
    const idField = schema[0]?.column_name;
    await api.delete(`/tables/${table}/${idField}/${id}`);
    loadTable();
  };

  return (
    <div className="table-container">

      <h2>{table}</h2>

      {/* ✅ Поиск и сортировка */}
      <div className="table-controls">

        <input
          className="search-input"
          placeholder="Поиск..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select
          className="sort-select"
          value={sortColumn}
          onChange={(e) => setSortColumn(e.target.value)}
        >
          <option value="">Сортировать по...</option>
          {schema.map(col => (
            <option key={col.column_name} value={col.column_name}>
              {col.column_name}
            </option>
          ))}
        </select>

        <select
          className="sort-select"
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value)}
        >
          <option value="ASC">↑ По возрастанию</option>
          <option value="DESC">↓ По убыванию</option>
        </select>

        <button
          className="sort-button"
          onClick={() => loadTable()}
        >
          Применить
        </button>

      </div>

      {/* ✅ Форма */}
      <div className="form-container">
        {schema.map(col => (
          <input
            key={col.column_name}
            placeholder={col.column_name}
            value={form[col.column_name] || ""}
            onChange={(e) =>
              setForm({ ...form, [col.column_name]: e.target.value })
            }
          />
        ))}

        <button className="btn-primary" onClick={handleSave}>
          {editingId ? "💾 Update" : "➕ Add"}
        </button>
      </div>

      {/* ✅ Таблица */}
      <table className="data-table">
        <thead>
          <tr>
            {schema.map(col => (
              <th key={col.column_name}>{col.column_name}</th>
            ))}
            <th>Actions</th>
          </tr>
        </thead>

        <tbody>
          {data.map((row, index) => (
            <tr key={index}>
              {schema.map(col => (
                <td key={col.column_name}>
                  {row[col.column_name]}
                </td>
              ))}
              <td className="actions">
                <button
                  className="btn-edit"
                  onClick={() => {
                    setEditingId(row[schema[0].column_name]);
                    setForm(row);
                  }}
                >
                  ✏ Edit
                </button>

                <button
                  className="btn-delete"
                  onClick={() =>
                    handleDelete(row[schema[0].column_name])
                  }
                >
                  🗑 Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

    </div>
  );
}