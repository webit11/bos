import React, { useState } from 'react';
import { useStateContext } from '../context/StateContext';
import { Plus, Trash2, Edit2, Search, X, Check, AlertTriangle, Package, Layers, CircleDot } from 'lucide-react';
import { Ingredient } from '../types';

export default function OwnerRawMaterialsView() {
  const {
    ingredients,
    materialCategories,
    brands,
    addIngredient,
    updateIngredient,
    deleteIngredient,
    selectedBrandId
  } = useStateContext();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  
  // Form State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [unit, setUnit] = useState('g');
  const [minStock, setMinStock] = useState(100);
  const [purchaseUnit, setPurchaseUnit] = useState('kg');
  const [purchasePrice, setPurchasePrice] = useState(0);
  const [purchaseQuantity, setPurchaseQuantity] = useState(1000);
  const [brandId, setBrandId] = useState('');
  const [status, setStatus] = useState<'active' | 'inactive'>('active');

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const activeBrandId = selectedBrandId || (brands && brands.length > 0 ? brands[0].id : 'brand-1');

  // Sync brandId with activeBrandId
  React.useEffect(() => {
    setBrandId(activeBrandId);
  }, [activeBrandId]);

  // Set default category when categories load for activeBrandId
  React.useEffect(() => {
    const brandCats = materialCategories.filter(cat => cat.brandId === activeBrandId);
    if (brandCats.length > 0) {
      setCategory(brandCats[0].name);
    } else {
      setCategory('');
    }
  }, [materialCategories, activeBrandId]);

  const handleEdit = (ing: Ingredient) => {
    setEditingId(ing.id);
    setName(ing.name);
    setCategory(ing.category);
    setUnit(ing.unit);
    setMinStock(ing.minStock);
    setPurchaseUnit(ing.purchaseUnit || 'kg');
    setPurchasePrice(ing.purchasePrice || 0);
    setPurchaseQuantity(ing.purchaseQuantity || 1000);
    setBrandId(ing.brandId);
    setStatus(ing.status || 'active');
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setName('');
    const brandCats = materialCategories.filter(cat => cat.brandId === activeBrandId);
    if (brandCats.length > 0) {
      setCategory(brandCats[0].name);
    } else {
      setCategory('');
    }
    setUnit('g');
    setMinStock(100);
    setPurchaseUnit('kg');
    setPurchasePrice(0);
    setPurchaseQuantity(1000);
    setBrandId(activeBrandId);
    setStatus('active');
    setErrorMsg(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!name.trim()) {
      setErrorMsg('Nama bahan baku harus diisi');
      return;
    }

    if (!category) {
      setErrorMsg('Kategori harus dipilih. Silakan buat kategori baru terlebih dahulu jika kosong.');
      return;
    }

    const finalBrandId = activeBrandId;

    const costPerUnit = purchasePrice > 0 ? Math.round(purchasePrice / purchaseQuantity) : 0;

    const payload = {
      brandId: finalBrandId,
      name: name.trim(),
      category,
      unit,
      minStock: Number(minStock) || 0,
      purchaseUnit,
      purchasePrice: Number(purchasePrice) || 0,
      purchaseQuantity: Number(purchaseQuantity) || 1,
      costPerUnit,
      status,
      stocks: editingId ? (ingredients.find(i => i.id === editingId)?.stocks || {}) : {}
    };

    if (editingId) {
      updateIngredient(editingId, payload);
      setSuccessMsg('Bahan baku master berhasil diperbarui');
      handleCancelEdit();
    } else {
      // Check duplication for new items
      const isDuplicate = ingredients.some(
        i => i.name.toLowerCase().trim() === name.toLowerCase().trim() && i.brandId === finalBrandId
      );
      if (isDuplicate) {
        setErrorMsg('Bahan baku dengan nama tersebut sudah terdaftar pada brand ini');
        return;
      }
      addIngredient(payload);
      setSuccessMsg('Bahan baku master berhasil ditambahkan');
      setName('');
      setPurchasePrice(0);
      setPurchaseQuantity(1000);
    }

    setTimeout(() => setSuccessMsg(null), 3000);
  };

  const handleDelete = (id: string) => {
    setErrorMsg(null);
    setSuccessMsg(null);

    const res = deleteIngredient(id);
    if (!res.success) {
      setErrorMsg(res.error || 'Gagal menghapus bahan baku');
    } else {
      setSuccessMsg('Bahan baku master berhasil dihapus');
      setTimeout(() => setSuccessMsg(null), 3000);
    }
  };

  // Filtered ingredients list
  const filtered = (ingredients || []).filter(ing => {
    // Only show active Brand Workspace raw materials
    if (ing.brandId !== activeBrandId) return false;
    
    // search matches name or category
    const matchesSearch = ing.name.toLowerCase().includes(search.toLowerCase()) || 
                          ing.category.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = categoryFilter === 'all' || ing.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="space-y-6 animate-fadeIn text-xs">
      {/* Alert Header */}
      {errorMsg && (
        <div className="bg-red-50 text-red-800 p-4 rounded-2xl flex items-start gap-3 shadow-3xs">
          <AlertTriangle className="w-5 h-5 shrink-0 text-red-600 mt-0.5" />
          <div className="flex-1">
            <h4 className="font-bold text-neutral-900">Gagal Melakukan Aksi</h4>
            <p className="text-[10px] font-medium leading-relaxed mt-0.5">{errorMsg}</p>
          </div>
          <button onClick={() => setErrorMsg(null)} className="text-red-500 hover:text-red-700">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {successMsg && (
        <div className="bg-emerald-50 text-emerald-800 p-4 rounded-2xl flex items-start gap-3 shadow-3xs">
          <Check className="w-5 h-5 shrink-0 text-emerald-600 mt-0.5" />
          <div className="flex-1">
            <h4 className="font-bold text-neutral-900">Aksi Berhasil</h4>
            <p className="text-[10px] font-medium leading-relaxed mt-0.5">{successMsg}</p>
          </div>
          <button onClick={() => setSuccessMsg(null)} className="text-emerald-500 hover:text-emerald-700">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Form: Add/Edit Raw Material */}
        <div className="bg-white p-6 rounded-[24px] shadow-xs space-y-4">
          <div>
            <h3 className="text-sm font-bold text-black uppercase tracking-wider">
              {editingId ? 'Edit Bahan Baku Master' : 'Bahan Baku Baru'}
            </h3>
            <p className="text-[10px] text-gray-400 font-semibold">
              {editingId ? 'Ubah data katalog bahan baku master' : 'Daftarkan katalog bahan baku master nasional'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <label className="text-[10px] font-extrabold text-neutral-500 uppercase tracking-wider">Nama Bahan Baku *</label>
              <input
                type="text"
                placeholder="Contoh: Susu Segar (Fresh Milk)"
                value={name}
                onChange={e => setName(e.target.value)}
                className="w-full p-3 border border-neutral-100 rounded-xl focus:outline-none font-semibold text-xs text-black"
                required
              />
            </div>

            <div className="grid grid-cols-1 gap-3">
              <div className="space-y-1">
                <label className="text-[10px] font-extrabold text-neutral-500 uppercase tracking-wider">Kategori *</label>
                <select
                  value={category}
                  onChange={e => setCategory(e.target.value)}
                  className="w-full p-3 border border-neutral-100 rounded-xl focus:outline-none font-bold text-xs text-black"
                  required
                >
                  {materialCategories.filter(cat => cat.brandId === activeBrandId).length === 0 ? (
                    <option value="">No categories available</option>
                  ) : (
                    materialCategories.filter(cat => cat.brandId === activeBrandId).map(cat => (
                      <option key={cat.id} value={cat.name}>{cat.name}</option>
                    ))
                  )}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[10px] font-extrabold text-neutral-500 uppercase tracking-wider">Satuan Resep *</label>
                <select
                  value={unit}
                  onChange={e => setUnit(e.target.value)}
                  className="w-full p-3 border border-neutral-100 rounded-xl focus:outline-none font-bold text-xs text-black"
                  required
                >
                  <option value="g">Gram (g)</option>
                  <option value="ml">Mililiter (ml)</option>
                  <option value="pcs">Pieces (pcs)</option>
                  <option value="liter">Liter (liter)</option>
                  <option value="kg">Kilogram (kg)</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-extrabold text-neutral-500 uppercase tracking-wider">Stok Aman Min *</label>
                <input
                  type="number"
                  value={minStock}
                  onChange={e => setMinStock(Number(e.target.value) || 0)}
                  className="w-full p-3 border border-neutral-100 rounded-xl focus:outline-none font-semibold text-xs text-black"
                  required
                  min="0"
                />
              </div>
            </div>

            <div className="border-t border-dashed border-gray-100 pt-3 space-y-3">
              <span className="text-[10px] font-black text-indigo-600 uppercase tracking-widest block">Metrik Pembelian & Estimasi HPP</span>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-extrabold text-neutral-500 uppercase tracking-wider">Satuan Pembelian</label>
                  <input
                    type="text"
                    placeholder="Contoh: Karton, Pack, Galon"
                    value={purchaseUnit}
                    onChange={e => setPurchaseUnit(e.target.value)}
                    className="w-full p-3 border border-neutral-100 rounded-xl focus:outline-none font-semibold text-xs text-black"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-extrabold text-neutral-500 uppercase tracking-wider">Qty per Pembelian</label>
                  <input
                    type="number"
                    value={purchaseQuantity}
                    onChange={e => setPurchaseQuantity(Number(e.target.value) || 1)}
                    className="w-full p-3 border border-neutral-100 rounded-xl focus:outline-none font-semibold text-xs text-black"
                    min="1"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-extrabold text-neutral-500 uppercase tracking-wider">Harga per Pembelian (Rp)</label>
                  <input
                    type="number"
                    value={purchasePrice}
                    onChange={e => setPurchasePrice(Number(e.target.value) || 0)}
                    className="w-full p-3 border border-neutral-100 rounded-xl focus:outline-none font-semibold text-xs text-black"
                    min="0"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-extrabold text-neutral-500 uppercase tracking-wider">Estimasi HPP / Satuan</label>
                  <div className="w-full p-3 bg-neutral-50 border border-neutral-100 rounded-xl font-bold text-xs text-neutral-700 font-mono">
                    Rp {purchasePrice > 0 ? Math.round(purchasePrice / purchaseQuantity).toLocaleString('id-ID') : '0'} / {unit}
                  </div>
                </div>
              </div>
            </div>

            {editingId && (
              <div className="space-y-1">
                <label className="text-[10px] font-extrabold text-neutral-500 uppercase tracking-wider">Status Bahan</label>
                <select
                  value={status}
                  onChange={e => setStatus(e.target.value as any)}
                  className="w-full p-3 border border-neutral-100 rounded-xl focus:outline-none font-bold text-xs text-black"
                >
                  <option value="active">🟢 Aktif</option>
                  <option value="inactive">🔴 Nonaktif (Sembunyikan dari Outlet)</option>
                </select>
              </div>
            )}

            <div className="flex gap-2">
              {editingId && (
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="flex-1 bg-gray-100 text-gray-700 hover:bg-gray-200 font-bold p-3 rounded-xl transition"
                >
                  Batal
                </button>
              )}
              <button
                type="submit"
                disabled={materialCategories.length === 0}
                className="flex-1 bg-black text-white hover:bg-neutral-900 font-bold p-3 rounded-xl flex items-center justify-center gap-2 transition disabled:opacity-50"
              >
                <Plus className="w-4 h-4" />
                <span>{editingId ? 'Simpan Perubahan' : 'Simpan Bahan Baku'}</span>
              </button>
            </div>
            
            {materialCategories.length === 0 && (
              <p className="text-[9px] text-red-500 font-semibold text-center">
                * Harap buat minimal satu Kategori Master terlebih dahulu.
              </p>
            )}
          </form>
        </div>

        {/* Right Section: List of Raw Materials */}
        <div className="lg:col-span-2 bg-white p-6 rounded-[24px] shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
            <div>
              <h3 className="text-sm font-bold text-black uppercase tracking-wider">Daftar Bahan Baku Master</h3>
              <p className="text-[10px] text-gray-400 font-semibold">Total: {filtered.length} bahan terdaftar</p>
            </div>

            <div className="flex gap-2">
              <div className="relative">
                <select
                  value={categoryFilter}
                  onChange={e => setCategoryFilter(e.target.value)}
                  className="appearance-none bg-neutral-50 pl-3 pr-8 py-2 border border-neutral-100 rounded-xl focus:outline-none text-xs font-bold text-neutral-600 cursor-pointer"
                >
                  <option value="all">📁 Semua Kategori</option>
                  {materialCategories.filter(cat => cat.brandId === activeBrandId).map(cat => (
                    <option key={cat.id} value={cat.name}>{cat.name}</option>
                  ))}
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-gray-400">
                  <Layers className="w-3.5 h-3.5" />
                </div>
              </div>

              <div className="relative">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Cari bahan..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="pl-9 pr-4 py-2 border border-neutral-100 rounded-xl focus:outline-none text-xs font-semibold text-black w-40"
                />
              </div>
            </div>
          </div>

          <div className="overflow-hidden border border-gray-50 rounded-2xl">
            <div className="divide-y divide-gray-50 max-h-[500px] overflow-y-auto">
              {filtered.map(ing => {
                const isSelectedForEdit = editingId === ing.id;
                const brandName = brands.find(b => b.id === ing.brandId)?.name || 'Semua Brand';

                return (
                  <div key={ing.id} className={`p-4 hover:bg-neutral-50/50 transition flex items-center justify-between gap-4 ${isSelectedForEdit ? 'bg-indigo-50/20' : ''}`}>
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-neutral-800 text-[11.5px]">{ing.name}</span>
                        {ing.status === 'inactive' && (
                          <span className="px-1.5 py-0.5 bg-red-50 text-red-600 rounded text-[8px] font-black uppercase">Nonaktif</span>
                        )}
                      </div>
                      
                      <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-gray-400 font-semibold">
                        <span className="flex items-center gap-1">
                          <Layers className="w-3.5 h-3.5 text-indigo-500" />
                          <span>Kategori: {ing.category}</span>
                        </span>
                        <span className="flex items-center gap-1">
                          <CircleDot className="w-3.5 h-3.5 text-amber-500" />
                          <span>Brand: {brandName}</span>
                        </span>
                        <span className="font-mono bg-neutral-100 text-neutral-600 px-1.5 py-0.5 rounded text-[9px]">
                          Satuan: {ing.unit} • Min: {ing.minStock} {ing.unit}
                        </span>
                      </div>

                      {ing.purchasePrice ? (
                        <div className="text-[10px] text-neutral-500 mt-1">
                          Pembelian: <span className="font-bold">{ing.purchaseQuantity} {ing.unit}</span> per <span className="font-bold uppercase text-neutral-600">{ing.purchaseUnit || 'Pack'}</span> @ <span className="font-mono font-bold text-black">Rp {ing.purchasePrice.toLocaleString('id-ID')}</span> 
                          <span className="text-indigo-600 font-extrabold ml-2">(HPP: Rp {ing.costPerUnit.toLocaleString('id-ID')}/{ing.unit})</span>
                        </div>
                      ) : null}
                    </div>

                    <div className="flex gap-1">
                      <button
                        onClick={() => handleEdit(ing)}
                        title="Edit Bahan"
                        className="p-2 text-gray-400 hover:text-black hover:bg-neutral-100 rounded-lg transition"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(ing.id)}
                        title="Hapus Bahan"
                        className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}

              {filtered.length === 0 && (
                <div className="p-12 text-center text-gray-400 font-semibold">
                  <Package className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <span>Tidak ada bahan baku master ditemukan.</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
