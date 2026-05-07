// frontend/src/components/TableView.js
import { useEffect, useState } from "react";
import { api } from "../api";

export default function TableView({ table }) {
  const [data, setData] = useState([]);
  const [schema, setSchema] = useState([]);
  const [form, setForm] = useState({});
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState(null); // Состояние для ошибок

  useEffect(() => {
    setError(null); // Сброс ошибки при смене таблицы
    loadTable();
  }, [table]);

  const loadTable = async () => {
    try {
      const [dataRes, schemaRes] = await Promise.all([
        api.get(`/tables/${table}`),
        api.get(`/tables/schema/${table}`)
      ]);
      setData(dataRes.data);
      setSchema(schemaRes.data);
    } catch (err) {
      if (err.response && err.response.status === 403) {
        setError("⛔ У вашей роли недостаточно прав для просмотра этой таблицы.");
      } else {
        setError("❌ Ошибка при загрузке данных.");
      }
    }
  };

  const handleSave = async () => {
    try {
        const idField = schema[0]?.column_name;
        if (editingId) {
          await api.put(`/tables/${table}/${idField}/${editingId}`, form);
        } else {
          await api.post(`/tables/${table}`, form);
        }
        setForm({});
        setEditingId(null);
        loadTable();
    } catch (err) {
        alert("Ошибка при сохранении. Возможно, у вас нет прав на редактирование.");
    }
  };

  const handleDelete = async (id) => {
    try {
        const idField = schema[0]?.column_name;
        await api.delete(`/tables/${table}/${idField}/${id}`);
        loadTable();
    } catch (err) {
        alert("Ошибка при удалении.");
    }
  };

  if (error) {
    return <div className="table-container"><h2 style={{ color: '#ef4444' }}>{error}</h2></div>;
  }

  return (
    <div className="table-container">
      <div className="table-header"><h2>{table}</h2></div>

      <div className="form-container">
        {schema.map(col => (
          <input
            key={col.column_name}
            placeholder={col.column_name}
            value={form[col.column_name] || ""}
            onChange={(e) => setForm({ ...form, [col.column_name]: e.target.value })}
          />
        ))}
        <button className="btn-primary" onClick={handleSave}>
          {editingId ? "💾 Update" : "➕ Add"}
        </button>
      </div>

      <table className="data-table">
        <thead>
          <tr>
            {schema.map(col => <th key={col.column_name}>{col.column_name}</th>)}
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {data.map((row, index) => (
            <tr key={index}>
              {schema.map(col => <td key={col.column_name}>{row[col.column_name]}</td>)}
              <td className="actions">
                <button className="btn-edit" onClick={() => { setEditingId(row[schema[0].column_name]); setForm(row); }}>✏ Edit</button>
                <button className="btn-delete" onClick={() => handleDelete(row[schema[0].column_name])}>🗑 Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}