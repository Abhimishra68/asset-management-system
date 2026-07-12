import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { apiFetch } from '../../utils/api';
import { Plus, ArrowLeft, Trash, Upload, Sparkles } from 'lucide-react';

export const AssetRegister: React.FC = () => {
  const navigate = useNavigate();
  const [categories, setCategories] = useState<any[]>([]);
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [serialNumber, setSerialNumber] = useState('');
  const [acquisitionDate, setAcquisitionDate] = useState('');
  const [acquisitionCost, setAcquisitionCost] = useState('');
  const [condition, setCondition] = useState('New');
  const [location, setLocation] = useState('');
  const [isBookable, setIsBookable] = useState(false);

  // Dynamic Fields
  const [categorySchema, setCategorySchema] = useState<any[]>([]);
  const [dynamicValues, setDynamicValues] = useState<Record<string, any>>({});

  // Files
  const [photoFiles, setPhotoFiles] = useState<File[]>([]);
  const [docFiles, setDocFiles] = useState<File[]>([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch Categories
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const data = await apiFetch('/org/categories');
        setCategories(data);
      } catch (e: any) {
        setError('Failed to fetch categories');
      }
    };
    fetchCategories();
  }, []);

  // Update dynamic fields when category changes
  useEffect(() => {
    if (!categoryId) {
      setCategorySchema([]);
      setDynamicValues({});
      return;
    }
    const cat = categories.find((c) => c.id === categoryId);
    if (cat && cat.customFields) {
      setCategorySchema(cat.customFields as any[]);
      // Init dynamic fields values
      const initial: Record<string, any> = {};
      (cat.customFields as any[]).forEach((f) => {
        if (f.type === 'boolean') initial[f.name] = false;
        else if (f.type === 'number') initial[f.name] = '';
        else initial[f.name] = '';
      });
      setDynamicValues(initial);
    } else {
      setCategorySchema([]);
      setDynamicValues({});
    }
  }, [categoryId, categories]);

  const handleDynamicChange = (fieldName: string, value: any) => {
    setDynamicValues({
      ...dynamicValues,
      [fieldName]: value,
    });
  };

  const handlePhotoDrop = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setPhotoFiles([...photoFiles, ...Array.from(e.target.files)]);
    }
  };

  const handleDocDrop = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setDocFiles([...docFiles, ...Array.from(e.target.files)]);
    }
  };

  const removePhoto = (index: number) => {
    setPhotoFiles(photoFiles.filter((_, i) => i !== index));
  };

  const removeDoc = (index: number) => {
    setDocFiles(docFiles.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('name', name);
      formData.append('categoryId', categoryId);
      formData.append('serialNumber', serialNumber);
      if (acquisitionDate) formData.append('acquisitionDate', acquisitionDate);
      if (acquisitionCost) formData.append('acquisitionCost', acquisitionCost);
      formData.append('condition', condition);
      formData.append('location', location);
      formData.append('isBookable', String(isBookable));

      // Append dynamic fields
      formData.append('customFields', JSON.stringify(dynamicValues));

      // Append photos and documents
      photoFiles.forEach((file) => {
        formData.append('photos', file);
      });
      docFiles.forEach((file) => {
        formData.append('documents', file);
      });

      // Submit via Fetch api (multipart/form-data)
      const token = localStorage.getItem('accessToken');
      const response = await fetch('/api/assets', {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `Request failed with status ${response.status}`);
      }

      navigate('/assets');
    } catch (err: any) {
      setError(err.message || 'Asset registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-5">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/assets')}
            className="p-2.5 rounded-xl border border-slate-800 hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-all"
          >
            <ArrowLeft size={16} />
          </button>
          <div>
            <h2 className="text-2xl font-bold tracking-tight">New Asset Registration</h2>
            <p className="text-sm text-slate-400">Add an inventory item with automated tagging and custom schemas.</p>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl border border-red-500/20 bg-red-500/10 text-red-400 text-sm">
          {error}
        </div>
      )}

      {/* Registration Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        
        {/* Core details panel */}
        <div className="p-6 bg-slate-900/40 border border-slate-800 rounded-2xl space-y-6">
          <span className="block text-sm font-bold text-slate-200 uppercase tracking-wide">Core Specifications</span>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Asset Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-800 bg-slate-950 text-slate-100 placeholder-slate-600 focus:outline-none focus:border-emerald-500 text-sm"
                placeholder="e.g. MacBook Pro 16-inch"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Asset Category</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-800 bg-slate-950 text-slate-100 focus:outline-none focus:border-emerald-500 text-sm"
                required
              >
                <option value="">Select a category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Serial Number</label>
              <input
                type="text"
                value={serialNumber}
                onChange={(e) => setSerialNumber(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-800 bg-slate-950 text-slate-100 placeholder-slate-600 focus:outline-none focus:border-emerald-500 text-sm"
                placeholder="e.g. C02F54X0MD6R"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Physical Location</label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-800 bg-slate-950 text-slate-100 placeholder-slate-600 focus:outline-none focus:border-emerald-500 text-sm"
                placeholder="e.g. HQ - Room 402, Shelf B"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Acquisition Date</label>
              <input
                type="date"
                value={acquisitionDate}
                onChange={(e) => setAcquisitionDate(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-800 bg-slate-950 text-slate-100 focus:outline-none focus:border-emerald-500 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Acquisition Cost (USD)</label>
              <input
                type="number"
                step="0.01"
                value={acquisitionCost}
                onChange={(e) => setAcquisitionCost(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-800 bg-slate-950 text-slate-100 placeholder-slate-600 focus:outline-none focus:border-emerald-500 text-sm"
                placeholder="e.g. 2499.00"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Initial Condition</label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-800 bg-slate-950 text-slate-100 focus:outline-none focus:border-emerald-500 text-sm"
              >
                <option value="New">New / Excellent</option>
                <option value="Good">Good</option>
                <option value="Fair">Fair / Used</option>
                <option value="Poor">Poor</option>
              </select>
            </div>

            <div className="flex items-center h-full pt-6">
              <label className="flex items-center gap-3 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={isBookable}
                  onChange={(e) => setIsBookable(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-850 bg-slate-950 text-emerald-500 focus:ring-0 focus:ring-offset-0 focus:outline-none transition-all cursor-pointer"
                />
                <div>
                  <span className="block text-sm font-semibold text-slate-200 group-hover:text-emerald-400 transition-colors">Resource Booking Calendar</span>
                  <span className="block text-xs text-slate-500 font-normal">Allow users to book this asset as a short-term shared resource.</span>
                </div>
              </label>
            </div>
          </div>
        </div>

        {/* Dynamic Category Specifications */}
        {categorySchema.length > 0 && (
          <div className="p-6 bg-slate-900/40 border border-slate-800 rounded-2xl space-y-6 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-full blur-xl"></div>
            
            <div className="flex items-center gap-2">
              <Sparkles size={16} className="text-emerald-400" />
              <span className="block text-sm font-bold text-slate-200 uppercase tracking-wide">Category Specifications</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {categorySchema.map((field) => (
                <div key={field.name}>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                    {field.name} {field.required && <span className="text-red-500">*</span>}
                  </label>
                  
                  {field.type === 'boolean' ? (
                    <select
                      value={String(dynamicValues[field.name])}
                      onChange={(e) => handleDynamicChange(field.name, e.target.value === 'true')}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-800 bg-slate-950 text-slate-100 focus:outline-none focus:border-emerald-500 text-sm"
                      required={field.required}
                    >
                      <option value="false">No / False</option>
                      <option value="true">Yes / True</option>
                    </select>
                  ) : field.type === 'number' ? (
                    <input
                      type="number"
                      value={dynamicValues[field.name] || ''}
                      onChange={(e) => handleDynamicChange(field.name, e.target.value ? Number(e.target.value) : '')}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-800 bg-slate-950 text-slate-100 placeholder-slate-600 focus:outline-none focus:border-emerald-500 text-sm"
                      required={field.required}
                    />
                  ) : field.type === 'date' ? (
                    <input
                      type="date"
                      value={dynamicValues[field.name] || ''}
                      onChange={(e) => handleDynamicChange(field.name, e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-800 bg-slate-950 text-slate-100 focus:outline-none focus:border-emerald-500 text-sm"
                      required={field.required}
                    />
                  ) : (
                    <input
                      type="text"
                      value={dynamicValues[field.name] || ''}
                      onChange={(e) => handleDynamicChange(field.name, e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-800 bg-slate-950 text-slate-100 placeholder-slate-600 focus:outline-none focus:border-emerald-500 text-sm"
                      required={field.required}
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Photo & Document Uploads */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Photo Dropzone */}
          <div className="p-6 bg-slate-900/40 border border-slate-800 rounded-2xl space-y-4">
            <span className="block text-sm font-bold text-slate-200 uppercase tracking-wide">Product Photos</span>
            
            <div className="border-2 border-dashed border-slate-800 hover:border-emerald-500/40 rounded-xl p-6 text-center cursor-pointer bg-slate-950/20 hover:bg-emerald-500/5 transition-all relative">
              <input
                type="file"
                multiple
                accept="image/*"
                onChange={handlePhotoDrop}
                className="absolute inset-0 opacity-0 cursor-pointer"
              />
              <Upload className="mx-auto text-slate-500 mb-2" size={24} />
              <span className="block text-xs font-semibold text-slate-300">Drag & drop photos or browse</span>
              <span className="block text-[10px] text-slate-500 mt-1">Supports PNG, JPEG, WEBP (Max 5MB)</span>
            </div>

            {photoFiles.length > 0 && (
              <div className="grid grid-cols-4 gap-2 pt-2">
                {photoFiles.map((file, idx) => (
                  <div key={idx} className="relative group rounded-lg overflow-hidden border border-slate-800 aspect-square bg-slate-950">
                    <img
                      src={URL.createObjectURL(file)}
                      alt="preview"
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removePhoto(idx)}
                      className="absolute inset-0 bg-red-600/80 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Trash size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Doc Dropzone */}
          <div className="p-6 bg-slate-900/40 border border-slate-800 rounded-2xl space-y-4">
            <span className="block text-sm font-bold text-slate-200 uppercase tracking-wide">Manuals & Documents</span>
            
            <div className="border-2 border-dashed border-slate-800 hover:border-emerald-500/40 rounded-xl p-6 text-center cursor-pointer bg-slate-950/20 hover:bg-emerald-500/5 transition-all relative">
              <input
                type="file"
                multiple
                accept=".pdf,.doc,.docx,.xls,.xlsx,.txt"
                onChange={handleDocDrop}
                className="absolute inset-0 opacity-0 cursor-pointer"
              />
              <Upload className="mx-auto text-slate-500 mb-2" size={24} />
              <span className="block text-xs font-semibold text-slate-300">Drag & drop document files</span>
              <span className="block text-[10px] text-slate-500 mt-1">Supports PDF, DOCX, XLSX (Max 10MB)</span>
            </div>

            {docFiles.length > 0 && (
              <div className="space-y-1.5 pt-2">
                {docFiles.map((file, idx) => (
                  <div key={idx} className="flex items-center justify-between text-xs p-2 rounded bg-slate-950 border border-slate-800">
                    <span className="text-slate-300 font-medium truncate max-w-[200px]">{file.name}</span>
                    <button
                      type="button"
                      onClick={() => removeDoc(idx)}
                      className="text-red-400 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Submit */}
        <div className="flex justify-end gap-3 border-t border-slate-800 pt-5">
          <button
            type="button"
            onClick={() => navigate('/assets')}
            className="py-2.5 px-6 rounded-xl border border-slate-800 hover:bg-slate-800 text-slate-300 font-semibold text-sm transition-all"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="py-2.5 px-6 rounded-xl bg-emerald-500 text-slate-950 hover:bg-emerald-400 font-semibold text-sm transition-all shadow-lg shadow-emerald-500/10"
          >
            {loading ? 'Registering...' : 'Register Asset'}
          </button>
        </div>

      </form>
    </div>
  );
};
