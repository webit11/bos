import React, { useState } from 'react';
import { useStateContext } from '../context/StateContext';
import { Plus, Trash2, Edit2, Search, X, Check, AlertTriangle } from 'lucide-react';

export default function OwnerRawCategoriesView() {
  const {
    materialCategories,
    addMaterialCategory,
    updateMaterialCategory,
    deleteMaterialCategory,
    selectedBrandId,
    brands
  } = useStateContext();

  const [search, setSearch] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const activeBrandId = selectedBrandId || (brands && brands.length > 0 ? brands[0].id : 'brand-1');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!name.trim()) {
      setErrorMsg('Nama kategori harus diisi');
      return;
    }

    // Check duplication for active brand
    const dup = materialCategories.some(
      c => c.brandId === activeBrandId && c.name.toLowerCase().trim() === name.toLowerCase().trim()
    );
    if (dup) {
      setErrorMsg('Kategori dengan nama tersebut sudah ada pada brand ini');
      return;
    }

    addMaterialCategory(name.trim(), description.trim(), activeBrandId);
    setName('');
    setDescription('');
    setSuccessMsg('Kategori baru berhasil ditambahkan');
    setTimeout(() => setSuccessMsg(null), 3000);
  };

  const handleSaveEdit = (id: string) => {
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!editName.trim()) {
      setErrorMsg('Nama kategori tidak boleh kosong');
      return;
    }

    // Check duplication for active brand
    const dup = materialCategories.some(
      c => c.id !== id && c.brandId === activeBrandId && c.name.toLowerCase().trim() === editName.toLowerCase().trim()
    );
    if (dup) {
      setErrorMsg('Nama kategori sudah digunakan oleh kategori lain pada brand ini');
      return;
    }

    updateMaterialCategory(id, editName.trim(), editDescription.trim(), activeBrandId);
    setEditingId(null);
    setSuccessMsg('Kategori berhasil diperbarui');
    setTimeout(() => setSuccessMsg(null), 3000);
  };

  const handleDelete = (id: string) => {
    setErrorMsg(null);
    setSuccessMsg(null);

    const res = deleteMaterialCategory(id);
    if (!res.success) {
      setErrorMsg(res.error || 'Gagal menghapus kategori');
    } else {
      setSuccessMsg('Kategori berhasil dihapus');
      setTimeout(() => setSuccessMsg(null), 3000);
    }
  };

  const filtered = (materialCategories || []).filter(cat => {
    if (cat.brandId !== activeBrandId) return false;
    return cat.name.toLowerCase().includes(search.toLowerCase()) ||
           (cat.description || '').toLowerCase().includes(search.toLowerCase());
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
        {/* Left Form: Add Category */}
        <div className="bg-white p-6 rounded-[24px] shadow-xs space-y-4">
          <div>
            <h3 className="text-sm font-bold text-black uppercase tracking-wider">Kategori Baru</h3>
            <p className="text-[10px] text-gray-400 font-semibold">Definisikan kategori bahan baku master nasional</p>
          </div>

          <form onSubmit={handleAdd} className="space-y-4">
            <div className="space-y-1">
              <label className="text-[10px] font-extrabold text-neutral-500 uppercase tracking-wider">Nama Kategori *</label>
              <input
                type="text"
                placeholder="Contoh: Gula, Kopi, Susu, Topping"
                value={name}
                onChange={e => setName(e.target.value)}
                className="w-full p-3 border border-neutral-100 rounded-xl focus:outline-none font-semibold text-xs text-black"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-extrabold text-neutral-500 uppercase tracking-wider">Deskripsi Singkat</label>
              <textarea
                placeholder="Tulis deskripsi atau penjelasannya..."
                value={description}
                onChange={e => setDescription(e.target.value)}
                className="w-full p-3 border border-neutral-100 rounded-xl focus:outline-none font-semibold text-xs text-black h-20 resize-none"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-black text-white hover:bg-neutral-900 font-bold p-3 rounded-xl flex items-center justify-center gap-2 transition"
            >
              <Plus className="w-4 h-4" />
              <span>Simpan Kategori</span>
            </button>
          </form>
        </div>

        {/* Right Section: List of Categories */}
        <div className="lg:col-span-2 bg-white p-6 rounded-[24px] shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
            <div>
              <h3 className="text-sm font-bold text-black uppercase tracking-wider">Daftar Kategori Master</h3>
              <p className="text-[10px] text-gray-400 font-semibold">Total: {materialCategories?.length || 0} Kategori terdaftar</p>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Cari kategori..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="pl-9 pr-4 py-2 border border-neutral-100 rounded-xl focus:outline-none text-xs font-semibold text-black w-48"
              />
            </div>
          </div>

          <div className="overflow-hidden border border-gray-50 rounded-2xl">
            <div className="divide-y divide-gray-50 max-h-[400px] overflow-y-auto">
              {filtered.map(cat => {
                const isEditing = editingId === cat.id;

                return (
                  <div key={cat.id} className="p-4 hover:bg-neutral-50/50 transition flex items-start justify-between gap-4">
                    {isEditing ? (
                      <div className="flex-1 space-y-3">
                        <input
                          type="text"
                          value={editName}
                          onChange={e => setEditName(e.target.value)}
                          className="w-full p-2 border border-neutral-200 rounded-lg text-xs font-semibold text-black"
                        />
                        <textarea
                          value={editDescription}
                          onChange={e => setEditDescription(e.target.value)}
                          className="w-full p-2 border border-neutral-200 rounded-lg text-[11px] font-semibold text-black h-14 resize-none"
                        />
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleSaveEdit(cat.id)}
                            className="bg-black text-white px-3 py-1.5 rounded-lg font-bold flex items-center gap-1 hover:bg-neutral-900 transition text-[10px]"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Simpan</span>
                          </button>
                          <button
                            onClick={() => setEditingId(null)}
                            className="bg-neutral-100 text-neutral-500 px-3 py-1.5 rounded-lg font-bold flex items-center gap-1 hover:bg-neutral-200 transition text-[10px]"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>Batal</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex-1 space-y-1 min-w-0">
                        <h4 className="font-extrabold text-neutral-900 text-sm">{cat.name}</h4>
                        <p className="text-[10.5px] text-gray-500 leading-relaxed font-medium">
                          {cat.description || <span className="text-gray-300 italic">Tidak ada deskripsi</span>}
                        </p>
                      </div>
                    )}

                    {!isEditing && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => {
                            setEditingId(cat.id);
                            setEditName(cat.name);
                            setEditDescription(cat.description || '');
                          }}
                          className="p-1.5 bg-neutral-50 hover:bg-neutral-100 text-neutral-500 hover:text-black rounded-lg transition"
                          title="Edit Kategori"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(cat.id)}
                          className="p-1.5 bg-neutral-50 hover:bg-red-50 text-neutral-400 hover:text-red-600 rounded-lg transition"
                          title="Hapus Kategori"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}

              {filtered.length === 0 && (
                <div className="p-12 text-center text-gray-400 font-semibold space-y-1">
                  <p>Tidak ada kategori bahan baku master yang ditemukan.</p>
                  <p className="text-[10px] text-gray-300 font-medium">Silakan tambahkan kategori baru di form sebelah kiri.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
