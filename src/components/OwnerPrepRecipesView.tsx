import React, { useState } from 'react';
import { useStateContext } from '../context/StateContext';
import { Plus, Trash2, Edit2, Search, X, Check, AlertTriangle, Layers, Calendar, User, ShoppingBag } from 'lucide-react';
import { PrepRecipe, PrepRecipeIngredient, Ingredient } from '../types';
import { calculateProductHPP, getPrepRecipeCostPerUnit, getPrepRecipeBatchCost } from '../utils/costing';

export default function OwnerPrepRecipesView() {
  const {
    prepRecipes,
    ingredients,
    products,
    brands,
    branches,
    warehouses,
    addPrepRecipe,
    updatePrepRecipe,
    deletePrepRecipe,
    producePrepRecipe,
    selectedBrandId
  } = useStateContext();

  // Search State
  const [search, setSearch] = useState('');

  // Modals
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isProduceOpen, setIsProduceOpen] = useState(false);
  const [activePrep, setActivePrep] = useState<PrepRecipe | null>(null);

  // Active Brand and Location lists
  const activeBrandId = selectedBrandId || brands[0]?.id || 'brand-1';
  const activeBranches = branches.filter(b => b.brandId === activeBrandId && b.status !== 'inactive');
  const activeWarehouses = warehouses.filter(w => w.brandId === activeBrandId);

  // Form Fields (Create/Edit)
  const [recipeId, setRecipeId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [brandId, setBrandId] = useState(selectedBrandId || brands[0]?.id || '');
  const [outputQty, setOutputQty] = useState<number>(1000);
  const [outputUnit, setOutputUnit] = useState('ml');
  const [selectedIngredients, setSelectedIngredients] = useState<PrepRecipeIngredient[]>([]);

  // Production Fields
  const [prodQty, setProdQty] = useState<number>(1000);
  const [prodOperator, setProdOperator] = useState('');
  const [prodBranchId, setProdBranchId] = useState('');

  // Alerts
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Filtered ingredients matching active brandId on form
  const filteredIngredientsForForm = ingredients.filter(ing => {
    const targetBrand = brandId || activeBrandId;
    return ing.brandId === targetBrand && ing.status !== 'inactive';
  });

  // Helper to open Create Form
  const openCreateForm = () => {
    setErrorMsg(null);
    setRecipeId(null);
    setName('');
    const targetBrand = selectedBrandId || brands[0]?.id || '';
    setBrandId(targetBrand);
    setOutputQty(1000);
    setOutputUnit('ml');
    const brandIngs = ingredients.filter(i => i.brandId === targetBrand && i.status !== 'inactive');
    setSelectedIngredients([{ ingredientId: brandIngs[0]?.id || ingredients[0]?.id || '', qty: 100 }]);
    setIsFormOpen(true);
  };

  // Helper to open Edit Form
  const openEditForm = (recipe: PrepRecipe) => {
    setErrorMsg(null);
    setRecipeId(recipe.id);
    setName(recipe.name);
    setBrandId(recipe.brandId);
    setOutputQty(recipe.outputQty);
    setOutputUnit(recipe.outputUnit);
    setSelectedIngredients(recipe.ingredients.length > 0 ? [...recipe.ingredients] : [{ ingredientId: ingredients[0]?.id || '', qty: 100 }]);
    setIsFormOpen(true);
  };

  // Form Ingredient Handling
  const addIngredientRow = () => {
    const brandIngs = ingredients.filter(i => i.brandId === brandId && i.status !== 'inactive');
    setSelectedIngredients([...selectedIngredients, { ingredientId: brandIngs[0]?.id || ingredients[0]?.id || '', qty: 10 }]);
  };

  const removeIngredientRow = (index: number) => {
    const updated = selectedIngredients.filter((_, i) => i !== index);
    setSelectedIngredients(updated);
  };

  const handleIngredientRowChange = (index: number, field: keyof PrepRecipeIngredient, value: string | number) => {
    const updated = selectedIngredients.map((item, i) => {
      if (i === index) {
        return { ...item, [field]: value };
      }
      return item;
    });
    setSelectedIngredients(updated);
  };

  // Submit Form (Create/Edit)
  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!name.trim()) {
      setErrorMsg('Nama resep prep harus diisi');
      return;
    }

    if (outputQty <= 0) {
      setErrorMsg('Jumlah output resep harus lebih besar dari 0');
      return;
    }

    if (selectedIngredients.length === 0) {
      setErrorMsg('Pilih minimal satu bahan baku');
      return;
    }

    // Filter out invalid rows or duplicate ingredients
    const validIngredients: PrepRecipeIngredient[] = [];
    const seenIds = new Set<string>();

    for (const ing of selectedIngredients) {
      if (!ing.ingredientId) continue;
      if (ing.qty <= 0) {
        setErrorMsg('Jumlah bahan baku harus lebih besar dari 0');
        return;
      }
      if (seenIds.has(ing.ingredientId)) {
        setErrorMsg('Ada bahan baku ganda di dalam formulasi resep');
        return;
      }
      seenIds.add(ing.ingredientId);
      validIngredients.push(ing);
    }

    if (validIngredients.length === 0) {
      setErrorMsg('Formulasi resep tidak valid');
      return;
    }

    const recipePayload = {
      brandId: brandId || activeBrandId,
      name: name.trim(),
      ingredients: validIngredients,
      outputQty,
      outputUnit
    };

    if (recipeId) {
      updatePrepRecipe(recipeId, recipePayload);
      setSuccessMsg('Resep prep berhasil diperbarui');
    } else {
      addPrepRecipe(recipePayload);
      setSuccessMsg('Resep prep baru berhasil disimpan');
    }

    setIsFormOpen(false);
    setTimeout(() => setSuccessMsg(null), 3000);
  };

  // Delete Handler
  const handleDeleteRecipe = (id: string) => {
    setErrorMsg(null);
    const res = deletePrepRecipe(id);
    if (!res.success) {
      setErrorMsg(res.error || 'Gagal menghapus resep prep');
    } else {
      setSuccessMsg('Resep prep berhasil dihapus');
      setTimeout(() => setSuccessMsg(null), 3000);
    }
  };

  // Production Handler
  const openProduceForm = (recipe: PrepRecipe) => {
    setErrorMsg(null);
    setActivePrep(recipe);
    setProdQty(recipe.outputQty);
    setProdOperator('');
    const firstLoc = activeBranches[0]?.id || activeWarehouses[0]?.id || '';
    setProdBranchId(firstLoc);
    setIsProduceOpen(true);
  };

  const handleProductionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!activePrep) return;
    if (prodQty <= 0) {
      setErrorMsg('Jumlah produksi harus lebih besar dari 0');
      return;
    }
    if (!prodOperator.trim()) {
      setErrorMsg('Nama operator harus diisi');
      return;
    }
    if (!prodBranchId) {
      setErrorMsg('Tentukan lokasi tujuan produksi');
      return;
    }

    const res = producePrepRecipe(activePrep.id, prodBranchId, prodQty, prodOperator.trim());
    if (!res.success) {
      setErrorMsg(res.error || 'Gagal memproses produksi');
    } else {
      const destinationName = branches.find(b => b.id === prodBranchId)?.name || warehouses.find(w => w.id === prodBranchId)?.name || prodBranchId;
      setSuccessMsg(`Produksi ${activePrep.name} sebanyak ${prodQty} ${activePrep.outputUnit} ke lokasi "${destinationName}" berhasil dicatat.`);
      setIsProduceOpen(false);
      setTimeout(() => setSuccessMsg(null), 4000);
    }
  };

  // Dynamic calculations for a recipe
  const getRecipeTotalCost = (recipe: PrepRecipe) => {
    return recipe.ingredients.reduce((sum, ing) => {
      const rawIng = ingredients.find(i => i.id === ing.ingredientId);
      return sum + (rawIng ? rawIng.costPerUnit * ing.qty : 0);
    }, 0);
  };

  const getRecipeCostPerUnit = (recipe: PrepRecipe) => {
    const total = getRecipeTotalCost(recipe);
    return recipe.outputQty > 0 ? total / recipe.outputQty : 0;
  };

  const filteredRecipes = (prepRecipes || []).filter(r => {
    const matchBrand = !selectedBrandId || r.brandId === selectedBrandId;
    return matchBrand && r.name.toLowerCase().includes(search.toLowerCase());
  });

  return (
    <div className="space-y-6 animate-fadeIn text-xs text-black">
      {/* Messages */}
      {errorMsg && (
        <div className="bg-red-50 text-red-800 p-4 rounded-2xl flex items-start gap-3 shadow-3xs">
          <AlertTriangle className="w-5 h-5 shrink-0 text-red-600 mt-0.5" />
          <div className="flex-1">
            <h4 className="font-bold text-neutral-900">Pemberitahuan Sistem</h4>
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

      {/* Main Container */}
      <div className="bg-white p-6 rounded-[24px] shadow-xs space-y-6">
        <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
          <div>
            <h2 className="text-lg font-bold tracking-tight">Formulasi Resep Prep (Semi-Finished Product)</h2>
            <p className="text-gray-400 font-semibold text-[10px] mt-0.5">
              Kelola bahan setengah jadi (seperti sirup racikan, adonan, saus) yang diproduksi mandiri dari bahan baku master di tingkat Brand.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Cari resep prep..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="pl-9 pr-4 py-2 border border-neutral-100 rounded-xl focus:outline-none text-xs font-semibold w-48"
              />
            </div>

            <button
              onClick={openCreateForm}
              className="bg-black hover:bg-neutral-900 text-white font-bold px-4 py-2 rounded-xl flex items-center gap-1.5 transition shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Resep Prep</span>
            </button>
          </div>
        </div>

        {/* Recipe Grid Card */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredRecipes.map(recipe => {
            const totalCost = getRecipeTotalCost(recipe);
            const costPerUnit = getRecipeCostPerUnit(recipe);
            
            // Total Brand Stock across all branches & warehouses of this brand
            const totalBrandStock = Object.keys(recipe.stocks || {}).reduce((sum, locId) => {
              const isBranch = activeBranches.some(b => b.id === locId);
              const isWarehouse = activeWarehouses.some(w => w.id === locId);
              if (isBranch || isWarehouse) {
                return sum + (recipe.stocks[locId] || 0);
              }
              return sum;
            }, 0);

            return (
              <div key={recipe.id} className="bg-neutral-50/50 hover:bg-neutral-50 transition p-5 rounded-[20px] flex flex-col justify-between shadow-3xs space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="p-2 bg-neutral-200/50 rounded-xl">
                        <Layers className="w-4 h-4 text-neutral-700" />
                      </div>
                      <div>
                        <h4 className="font-extrabold text-neutral-900 text-sm">{recipe.name}</h4>
                        <span className="text-[9px] bg-neutral-200/80 px-1.5 py-0.5 rounded-md font-bold text-neutral-600">
                          {brands.find(b => b.id === recipe.brandId)?.name || 'Multi-Brand'}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => openEditForm(recipe)}
                        className="p-1.5 bg-white hover:bg-neutral-100 rounded-lg text-neutral-500 hover:text-black transition border border-gray-100"
                        title="Edit Formula"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteRecipe(recipe.id)}
                        className="p-1.5 bg-white hover:bg-red-50 rounded-lg text-neutral-400 hover:text-red-600 transition border border-gray-100"
                        title="Hapus Resep"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Stock Levels across Branches & Warehouses of the active Brand */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center">
                      <p className="text-[9px] font-extrabold text-neutral-400 uppercase tracking-wider">Lokasi & Stok ({recipe.outputUnit})</p>
                      <span className="text-[9.5px] font-black bg-neutral-200/50 text-neutral-800 px-1.5 py-0.5 rounded-md">
                        Total Brand: {totalBrandStock.toLocaleString('id-ID')}
                      </span>
                    </div>
                    <div className="bg-white p-3 rounded-2xl shadow-3xs space-y-2 border border-neutral-100/40 max-h-[140px] overflow-y-auto">
                      {activeBranches.map(b => {
                        const stock = recipe.stocks?.[b.id] || 0;
                        return (
                          <div key={b.id} className="flex justify-between items-center text-[10px]">
                            <span className="font-bold text-neutral-600">Cabang: {b.name}</span>
                            <span className="font-mono font-extrabold text-neutral-900">{stock.toLocaleString('id-ID')}</span>
                          </div>
                        );
                      })}
                      {activeWarehouses.map(w => {
                        const stock = recipe.stocks?.[w.id] || 0;
                        return (
                          <div key={w.id} className="flex justify-between items-center text-[10px]">
                            <span className="font-bold text-indigo-600">Gudang: {w.name}</span>
                            <span className="font-mono font-extrabold text-neutral-900">{stock.toLocaleString('id-ID')}</span>
                          </div>
                        );
                      })}
                      {activeBranches.length === 0 && activeWarehouses.length === 0 && (
                        <div className="text-center text-[10px] text-gray-400 italic font-medium py-1">Tidak ada lokasi aktif</div>
                      )}
                    </div>
                  </div>

                  {/* Catat Produksi Button */}
                  <button
                    onClick={() => openProduceForm(recipe)}
                    className="w-full bg-black hover:bg-neutral-900 text-white font-extrabold py-2 rounded-xl transition text-[10px] flex items-center justify-center gap-1.5 shadow-3xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Catat Produksi Mandiri</span>
                  </button>

                  {/* Recipe Formula Details */}
                  <div className="space-y-1.5 pt-1">
                    <p className="text-[9px] font-extrabold text-neutral-400 uppercase tracking-wider">Formulasi Resep (Standard {recipe.outputQty} {recipe.outputUnit}):</p>
                    <div className="space-y-1">
                      {recipe.ingredients.map(ing => {
                        const rawIng = ingredients.find(i => i.id === ing.ingredientId);
                        return (
                          <div key={ing.ingredientId} className="flex justify-between items-center bg-white/50 px-2 py-1 rounded-lg text-[10.5px]">
                            <span className="font-bold text-neutral-700">{rawIng?.name || 'Bahan baku'}</span>
                            <span className="font-mono font-medium text-neutral-500">
                              {ing.qty.toLocaleString('id-ID')} {rawIng?.unit || 'unit'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Costs & Valuations */}
                <div className="border-t border-neutral-100 pt-3 space-y-1.5">
                  <div className="flex justify-between items-center text-[10.5px]">
                    <span className="text-gray-400 font-semibold">Total Biaya Formula:</span>
                    <span className="font-extrabold text-black">
                      Rp {totalCost.toLocaleString('id-ID')}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-[10.5px]">
                    <span className="text-gray-400 font-semibold">Biaya per {recipe.outputUnit}:</span>
                    <span className="font-black text-neutral-900">
                      Rp {costPerUnit.toLocaleString('id-ID', { maximumFractionDigits: 1 })}
                    </span>
                  </div>
                </div>

                {/* Intelijen Analisis F&B */}
                <div className="border-t border-dashed border-neutral-200 pt-3 space-y-2">
                  <span className="text-[9px] font-extrabold text-indigo-500 uppercase tracking-wider block">Analisis Sistem F&B:</span>
                  
                  {(() => {
                    const productsUsingPrep = (products || []).filter(p => p.recipe.some(bom => bom.type === 'prep' && bom.ingredientId === recipe.id));
                    const safetyThreshold = recipe.outputQty * 2;
                    const needsProduction = totalBrandStock < safetyThreshold;
                    const suggestedProdQty = needsProduction ? Math.ceil((safetyThreshold - totalBrandStock) / recipe.outputQty) * recipe.outputQty : 0;

                    return (
                      <>
                        <div className="flex justify-between items-center text-[10.5px]">
                          <span className="text-gray-400 font-semibold">Rekomendasi Produksi:</span>
                          <span className={`font-bold ${needsProduction ? 'text-indigo-600 font-bold' : 'text-emerald-600'}`}>
                            {needsProduction ? `Produksi +${suggestedProdQty} ${recipe.outputUnit} (${suggestedProdQty / recipe.outputQty} Batch)` : 'Aman (Stok Cukup)'}
                          </span>
                        </div>

                        {productsUsingPrep.length > 0 ? (
                          <div className="space-y-1.5 mt-1.5">
                            {productsUsingPrep.slice(0, 2).map(p => {
                              const bomItem = p.recipe.find(bom => bom.type === 'prep' && bom.ingredientId === recipe.id);
                              if (!bomItem) return null;
                              const servingsRemaining = bomItem.qty > 0 ? Math.floor(totalBrandStock / bomItem.qty) : 0;
                              const costShare = bomItem.qty * costPerUnit;
                              const productHpp = calculateProductHPP(p, ingredients, prepRecipes);
                              const hppPercentage = productHpp > 0 ? (costShare / productHpp) * 100 : 0;

                              return (
                                <div key={p.id} className="bg-white p-2 rounded-xl space-y-1 shadow-3xs border border-gray-50">
                                  <div className="flex justify-between font-bold text-[10px] text-neutral-800">
                                    <span>Menu: {p.name}</span>
                                    <span className="text-indigo-600">Sisa ~{servingsRemaining} porsi</span>
                                  </div>
                                  <div className="flex justify-between text-[9px] text-neutral-500">
                                    <span>Kontribusi HPP:</span>
                                    <span className="font-semibold font-mono">Rp {costShare.toLocaleString('id-ID')} ({hppPercentage.toFixed(1)}%)</span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="text-[9px] text-gray-400 font-semibold italic">Belum digunakan di menu manapun</div>
                        )}
                      </>
                    );
                  })()}
                </div>
              </div>
            );
          })}

          {filteredRecipes.length === 0 && (
            <div className="col-span-full p-12 text-center text-gray-400 font-semibold space-y-1 bg-neutral-50 rounded-[20px]">
              <p>Belum ada formulasi resep prep (semi-finished) yang terdaftar.</p>
              <p className="text-[10px] text-gray-300 font-medium">Klik tombol "Tambah Resep Prep" di atas untuk memulai racikan baru.</p>
            </div>
          )}
        </div>
      </div>

      {/* 1. Modal Form: Create/Edit Resep Prep */}
      {isFormOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fadeIn text-xs text-black">
          <div className="bg-white rounded-[24px] max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 shadow-xl space-y-4">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider">{recipeId ? 'Edit Resep Prep' : 'Buat Resep Prep Baru'}</h3>
                <p className="text-[10px] text-gray-400 font-semibold">Definisikan formulasi bahan setengah jadi nasional</p>
              </div>
              <button onClick={() => setIsFormOpen(false)} className="p-1.5 bg-neutral-50 hover:bg-neutral-100 text-gray-400 hover:text-black rounded-lg transition">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="space-y-4">
              <div className={`grid ${selectedBrandId ? 'grid-cols-1' : 'grid-cols-2'} gap-4`}>
                <div className="space-y-1">
                  <label className="text-[10px] font-extrabold text-neutral-400 uppercase tracking-wider">Nama Resep *</label>
                  <input
                    type="text"
                    placeholder="Contoh: Air Gula, Sirup Pandan Racik"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    className="w-full p-2.5 border border-neutral-100 rounded-xl focus:outline-none font-semibold text-xs text-black"
                    required
                  />
                </div>
                {!selectedBrandId && (
                  <div className="space-y-1">
                    <label className="text-[10px] font-extrabold text-neutral-400 uppercase tracking-wider">Brand Kepemilikan</label>
                    <select
                      value={brandId}
                      onChange={e => setBrandId(e.target.value)}
                      className="w-full p-2.5 border border-neutral-100 rounded-xl bg-white focus:outline-none font-semibold text-xs text-black"
                    >
                      {brands.map(b => (
                        <option key={b.id} value={b.id}>{b.name}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-extrabold text-neutral-400 uppercase tracking-wider">Output Standar (Qty) *</label>
                  <input
                    type="number"
                    value={outputQty}
                    onChange={e => setOutputQty(Number(e.target.value))}
                    className="w-full p-2.5 border border-neutral-100 rounded-xl focus:outline-none font-mono font-bold text-xs text-black"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-extrabold text-neutral-400 uppercase tracking-wider">Satuan Output (Unit) *</label>
                  <input
                    type="text"
                    placeholder="ml, gram, porsi"
                    value={outputUnit}
                    onChange={e => setOutputUnit(e.target.value)}
                    className="w-full p-2.5 border border-neutral-100 rounded-xl focus:outline-none font-semibold text-xs text-black"
                    required
                  />
                </div>
              </div>

              {/* Formulation Section */}
              <div className="border-t border-neutral-100 pt-4 space-y-3">
                <div className="flex justify-between items-center">
                  <label className="text-[10px] font-black text-neutral-500 uppercase tracking-wider">Formulasi Komposisi Bahan Baku Master</label>
                  <button
                    type="button"
                    onClick={addIngredientRow}
                    className="bg-black hover:bg-neutral-900 text-white font-bold px-2 py-1 rounded-lg text-[9px] flex items-center gap-1 transition"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Bahan</span>
                  </button>
                </div>

                <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                  {selectedIngredients.map((row, index) => {
                    const matchedRaw = ingredients.find(i => i.id === row.ingredientId);
                    return (
                      <div key={index} className="flex gap-2 items-center">
                        <select
                          value={row.ingredientId}
                          onChange={e => handleIngredientRowChange(index, 'ingredientId', e.target.value)}
                          className="flex-1 p-2 border border-neutral-100 rounded-xl bg-white focus:outline-none font-semibold text-xs text-black"
                        >
                          {filteredIngredientsForForm.map(ing => (
                            <option key={ing.id} value={ing.id}>
                              {ing.name} ({ing.unit})
                            </option>
                          ))}
                        </select>

                        <div className="w-24 relative">
                          <input
                            type="number"
                            value={row.qty}
                            onChange={e => handleIngredientRowChange(index, 'qty', Number(e.target.value))}
                            className="w-full p-2 pr-8 border border-neutral-100 rounded-xl focus:outline-none font-mono font-bold text-xs text-black text-right"
                            placeholder="Qty"
                          />
                          <span className="absolute right-2.5 top-2 text-[9px] font-bold text-neutral-400">
                            {matchedRaw?.unit || ''}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeIngredientRow(index)}
                          className="p-2 hover:bg-red-50 text-neutral-400 hover:text-red-600 rounded-xl transition border border-neutral-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}

                  {selectedIngredients.length === 0 && (
                    <p className="text-center text-gray-400 py-4 font-semibold">Belum ada bahan baku yang dimasukkan.</p>
                  )}
                </div>
              </div>

              <div className="flex gap-2 pt-4">
                <button
                  type="submit"
                  className="flex-1 bg-black text-white hover:bg-neutral-900 font-bold p-3 rounded-xl transition"
                >
                  {recipeId ? 'Simpan Perubahan' : 'Buat Resep Prep'}
                </button>
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="bg-neutral-100 hover:bg-neutral-200 text-neutral-500 font-bold px-5 rounded-xl transition"
                >
                  Batal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. Modal Produce: Catat Produksi Prep Recipe */}
      {isProduceOpen && activePrep && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fadeIn text-xs text-black">
          <div className="bg-white rounded-[24px] max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider">Catat Produksi Mandiri</h3>
                <p className="text-[10px] text-gray-400 font-semibold">{activePrep.name}</p>
              </div>
              <button onClick={() => setIsProduceOpen(false)} className="p-1.5 bg-neutral-50 hover:bg-neutral-100 text-gray-400 hover:text-black rounded-lg transition">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleProductionSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-extrabold text-neutral-400 uppercase tracking-wider">Lokasi Tujuan Produksi (Branch / Warehouse) *</label>
                <select
                  value={prodBranchId}
                  onChange={e => setProdBranchId(e.target.value)}
                  className="w-full p-2.5 border border-neutral-100 rounded-xl bg-white focus:outline-none font-semibold text-xs text-black"
                >
                  <optgroup label="Cabang (Branches)">
                    {activeBranches.map(b => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </optgroup>
                  <optgroup label="Gudang (Warehouses)">
                    {activeWarehouses.map(w => (
                      <option key={w.id} value={w.id}>{w.name}</option>
                    ))}
                  </optgroup>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-extrabold text-neutral-400 uppercase tracking-wider">Jumlah Produksi ({activePrep.outputUnit}) *</label>
                  <input
                    type="number"
                    value={prodQty}
                    onChange={e => setProdQty(Number(e.target.value))}
                    className="w-full p-2.5 border border-neutral-100 rounded-xl focus:outline-none font-mono font-bold text-xs text-black"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-extrabold text-neutral-400 uppercase tracking-wider">Operator / Koki Utama *</label>
                  <input
                    type="text"
                    placeholder="Nama Operator"
                    value={prodOperator}
                    onChange={e => setProdOperator(e.target.value)}
                    className="w-full p-2.5 border border-neutral-100 rounded-xl focus:outline-none font-semibold text-xs text-black"
                    required
                  />
                </div>
              </div>

              {/* Requirement Check Panel */}
              <div className="bg-neutral-50 p-4 rounded-2xl border border-neutral-100 space-y-2">
                <h4 className="text-[9.5px] font-black text-neutral-500 uppercase">Kalkulasi Kebutuhan Bahan Baku Riil:</h4>
                <div className="space-y-1.5 text-[10.5px]">
                  {activePrep.ingredients.map(ing => {
                    const rawIng = ingredients.find(i => i.id === ing.ingredientId);
                    const needed = (ing.qty / activePrep.outputQty) * prodQty;
                    const available = rawIng?.stocks?.[prodBranchId] || 0;
                    const hasEnough = available >= needed;

                    return (
                      <div key={ing.ingredientId} className="flex justify-between items-center">
                        <span className="font-bold text-neutral-700">{rawIng?.name || 'Bahan'}</span>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-medium">
                            Butuh: {needed.toLocaleString('id-ID')} / Ada: {available.toLocaleString('id-ID')} {rawIng?.unit}
                          </span>
                          {hasEnough ? (
                            <span className="text-emerald-600 font-extrabold">✓ Ready</span>
                          ) : (
                            <span className="text-red-600 font-extrabold">✗ Kurang</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  type="submit"
                  className="flex-1 bg-black hover:bg-neutral-900 text-white font-bold p-3 rounded-xl transition"
                >
                  Konfirmasi & Kurangi Stok
                </button>
                <button
                  type="button"
                  onClick={() => setIsProduceOpen(false)}
                  className="bg-neutral-100 hover:bg-neutral-200 text-neutral-500 font-bold px-5 rounded-xl transition"
                >
                  Batal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
