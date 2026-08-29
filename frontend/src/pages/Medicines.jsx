import React, { useState, useEffect } from 'react';
import { 
  Pill, 
  Search, 
  Plus, 
  Edit, 
  Trash2, 
  X, 
  Filter, 
  CheckCircle, 
  Barcode, 
  AlertCircle 
} from 'lucide-react';
import { api } from '../api/client';

export default function Medicines() {
  const [medicines, setMedicines] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingMed, setEditingMed] = useState(null);
  const [error, setError] = useState('');

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    generic_name: '',
    category_id: '',
    manufacturer: '',
    unit: 'Tablet',
    pack_size: 1,
    barcode: '',
    rack_location: '',
    description: '',
    how_it_works_en: '',
    how_it_works_ur: ''
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      let query = `/medicines?`;
      if (search) query += `search=${encodeURIComponent(search)}&`;
      if (selectedCategory) query += `category_id=${selectedCategory}&`;
      
      const [medRes, catRes] = await Promise.all([
        api.get(query),
        api.get('/medicines/categories')
      ]);

      if (medRes.success) setMedicines(medRes.data);
      if (catRes.success) setCategories(catRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [search, selectedCategory]);

  const handleOpenAdd = () => {
    setEditingMed(null);
    setFormData({
      name: '',
      generic_name: '',
      category_id: categories.length > 0 ? categories[0].id : '',
      manufacturer: '',
      unit: 'Tablet',
      pack_size: 1,
      barcode: '',
      rack_location: '',
      description: '',
      how_it_works_en: '',
      how_it_works_ur: ''
    });
    setError('');
    setShowModal(true);
  };

  const handleOpenEdit = (med) => {
    setEditingMed(med);
    setFormData({
      name: med.name,
      generic_name: med.generic_name || '',
      category_id: med.category_id || (categories.length > 0 ? categories[0].id : ''),
      manufacturer: med.manufacturer || '',
      unit: med.unit || 'Tablet',
      pack_size: med.pack_size || 1,
      barcode: med.barcode || '',
      rack_location: med.rack_location || '',
      description: med.description || '',
      how_it_works_en: med.how_it_works_en || '',
      how_it_works_ur: med.how_it_works_ur || ''
    });
    setError('');
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setError('Medicine name is required');
      return;
    }

    try {
      if (editingMed) {
        await api.put(`/medicines/${editingMed.id}`, formData);
      } else {
        await api.post('/medicines', formData);
      }
      setShowModal(false);
      fetchData();
    } catch (err) {
      setError(err.message || 'Failed to save medicine');
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Are you sure you want to deactivate "${name}"?`)) return;
    try {
      await api.delete(`/medicines/${id}`);
      fetchData();
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Top Filter and Action Bar */}
      <div className="glass-card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flex: 1, minWidth: '300px' }}>
          <div className="search-box" style={{ flex: 1 }}>
            <Search size={18} />
            <input
              type="text"
              className="form-input"
              placeholder="Search by brand name, generic formula, barcode..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div style={{ width: '200px' }}>
            <select
              className="form-select"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
            >
              <option value="">All Categories</option>
              {categories.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
        </div>

        <button className="btn btn-primary" onClick={handleOpenAdd}>
          <Plus size={18} />
          <span>Add New Medicine</span>
        </button>
      </div>

      {/* Medicines Table */}
      <div className="glass-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="table-container" style={{ border: 'none' }}>
          <table className="custom-table">
            <thead>
              <tr>
                <th>Brand Name</th>
                <th>Generic Formula</th>
                <th>Category</th>
                <th>Unit / Pack</th>
                <th>Rack Location</th>
                <th>Current Stock</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="8" style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                    Loading medicines catalog...
                  </td>
                </tr>
              ) : medicines.length === 0 ? (
                <tr>
                  <td colSpan="8" style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                    No medicines found matching your criteria.
                  </td>
                </tr>
              ) : (
                medicines.map((med) => (
                  <tr key={med.id}>
                    <td>
                      <div style={{ fontWeight: 700, color: '#f8fafc', fontSize: '0.925rem' }}>{med.name}</div>
                      {med.manufacturer && <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{med.manufacturer}</div>}
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>
                      {med.generic_name || '—'}
                    </td>
                    <td>
                      <span className="badge badge-primary" style={{ fontSize: '0.7rem' }}>
                        {med.category_name || 'General'}
                      </span>
                    </td>
                    <td>
                      <span style={{ fontSize: '0.8rem' }}>{med.unit} (x{med.pack_size})</span>
                    </td>
                    <td>
                      <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: '#38bdf8' }}>
                        {med.rack_location || '—'}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${med.total_stock > 10 ? 'badge-success' : med.total_stock > 0 ? 'badge-warning' : 'badge-danger'}`}>
                        {med.total_stock} {med.unit}s
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${med.is_active ? 'badge-success' : 'badge-danger'}`}>
                        {med.is_active ? 'Active' : 'Disabled'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: '0.35rem' }}>
                        <button 
                          className="btn-icon" 
                          title="Edit Medicine"
                          onClick={() => handleOpenEdit(med)}
                        >
                          <Edit size={15} />
                        </button>
                        <button 
                          className="btn-icon" 
                          style={{ color: '#ef4444' }}
                          title="Deactivate"
                          onClick={() => handleDelete(med.id, med.name)}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>
                {editingMed ? 'Edit Medicine Master' : 'Add New Medicine'}
              </h3>
              <button className="btn-icon" onClick={() => setShowModal(false)}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {error && (
                  <div style={{ padding: '0.6rem 1rem', background: 'rgba(239, 68, 68, 0.15)', color: '#f87171', borderRadius: 'var(--radius-md)', fontSize: '0.85rem' }}>
                    {error}
                  </div>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Brand Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. Panadol 500mg"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Generic Formula</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. Paracetamol"
                      value={formData.generic_name}
                      onChange={(e) => setFormData({ ...formData, generic_name: e.target.value })}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Category</label>
                    <select
                      className="form-select"
                      value={formData.category_id}
                      onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
                    >
                      {categories.map(c => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Manufacturer</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. GSK Pakistan"
                      value={formData.manufacturer}
                      onChange={(e) => setFormData({ ...formData, manufacturer: e.target.value })}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Unit</label>
                    <select
                      className="form-select"
                      value={formData.unit}
                      onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                    >
                      <option value="Tablet">Tablet</option>
                      <option value="Capsule">Capsule</option>
                      <option value="Syrup">Syrup (Bottle)</option>
                      <option value="Injection">Injection (Vial/Ampoule)</option>
                      <option value="Ointment">Ointment / Cream (Tube)</option>
                      <option value="Drops">Eye/Ear Drops</option>
                      <option value="Sachet">Sachet</option>
                      <option value="Inhaler">Inhaler</option>
                      <option value="Piece">Piece / Device</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Pack Size</label>
                    <input
                      type="number"
                      className="form-input"
                      min="1"
                      value={formData.pack_size}
                      onChange={(e) => setFormData({ ...formData, pack_size: parseInt(e.target.value) || 1 })}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Rack / Shelf</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. Rack A-02"
                      value={formData.rack_location}
                      onChange={(e) => setFormData({ ...formData, rack_location: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Barcode / GTIN</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Scan or enter barcode"
                    value={formData.barcode}
                    onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingMed ? 'Save Changes' : 'Create Medicine'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
