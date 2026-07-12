import React, { useState, useEffect } from 'react';
import { apiFetch } from '../../utils/api';
import { Role, Status } from '@assetflow/shared';
import { Plus, Check, ChevronsUpDown, ShieldAlert, Award, Building, FolderTree, Users } from 'lucide-react';

export const OrgSetup: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'dept' | 'cat' | 'emp'>('dept');
  
  // Department State
  const [departments, setDepartments] = useState<any[]>([]);
  const [deptName, setDeptName] = useState('');
  const [deptParentId, setDeptParentId] = useState('');
  const [deptHeadId, setDeptHeadId] = useState('');
  const [deptStatus, setDeptStatus] = useState<Status>(Status.Active);
  const [editingDeptId, setEditingDeptId] = useState<string | null>(null);

  // Category State
  const [categories, setCategories] = useState<any[]>([]);
  const [catName, setCatName] = useState('');
  const [customFields, setCustomFields] = useState<Array<{ name: string; type: 'string' | 'number' | 'boolean' | 'date'; required: boolean }>>([]);
  const [newFieldName, setNewFieldName] = useState('');
  const [newFieldType, setNewFieldType] = useState<'string' | 'number' | 'boolean' | 'date'>('string');
  const [newFieldRequired, setNewFieldRequired] = useState(false);

  // Employee State
  const [employees, setEmployees] = useState<any[]>([]);
  const [empSearch, setEmpSearch] = useState('');
  const [empDeptFilter, setEmpDeptFilter] = useState('');
  const [empRoleFilter, setEmpRoleFilter] = useState('');

  // General Notification
  const [msg, setMsg] = useState<{ text: string; isError: boolean } | null>(null);

  const showMsg = (text: string, isError = false) => {
    setMsg({ text, isError });
    setTimeout(() => setMsg(null), 4000);
  };

  // Fetch functions
  const fetchDepts = async () => {
    try {
      const data = await apiFetch('/org/departments');
      setDepartments(data);
    } catch (e: any) {
      showMsg(e.message, true);
    }
  };

  const fetchCats = async () => {
    try {
      const data = await apiFetch('/org/categories');
      setCategories(data);
    } catch (e: any) {
      showMsg(e.message, true);
    }
  };

  const fetchEmps = async () => {
    try {
      const params = new URLSearchParams();
      if (empSearch) params.append('search', empSearch);
      if (empDeptFilter) params.append('departmentId', empDeptFilter);
      if (empRoleFilter) params.append('role', empRoleFilter);
      
      const data = await apiFetch(`/org/employees?${params.toString()}`);
      setEmployees(data);
    } catch (e: any) {
      showMsg(e.message, true);
    }
  };

  useEffect(() => {
    fetchDepts();
    fetchCats();
    fetchEmps();
  }, []);

  useEffect(() => {
    if (activeTab === 'emp') {
      fetchEmps();
    }
  }, [empSearch, empDeptFilter, empRoleFilter, activeTab]);

  // Handle department creation/updates
  const handleSaveDept = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        name: deptName,
        parentId: deptParentId || undefined,
        headId: deptHeadId || undefined,
        status: deptStatus,
      };

      if (editingDeptId) {
        await apiFetch(`/org/departments/${editingDeptId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showMsg('Department updated successfully');
      } else {
        await apiFetch('/org/departments', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showMsg('Department created successfully');
      }

      setDeptName('');
      setDeptParentId('');
      setDeptHeadId('');
      setEditingDeptId(null);
      fetchDepts();
    } catch (e: any) {
      showMsg(e.message, true);
    }
  };

  // Add custom field to category definition
  const handleAddField = () => {
    if (!newFieldName.trim()) return;
    setCustomFields([
      ...customFields,
      { name: newFieldName.trim(), type: newFieldType, required: newFieldRequired },
    ]);
    setNewFieldName('');
    setNewFieldRequired(false);
  };

  const handleRemoveField = (index: number) => {
    setCustomFields(customFields.filter((_, i) => i !== index));
  };

  // Handle category creation
  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/org/categories', {
        method: 'POST',
        body: JSON.stringify({
          name: catName,
          customFields,
        }),
      });
      showMsg('Category created successfully');
      setCatName('');
      setCustomFields([]);
      fetchCats();
    } catch (e: any) {
      showMsg(e.message, true);
    }
  };

  // Handle user promotion
  const handlePromote = async (employeeId: string, role: Role) => {
    try {
      await apiFetch(`/org/employees/${employeeId}/promote`, {
        method: 'POST',
        body: JSON.stringify({ role }),
      });
      showMsg('User role updated successfully');
      fetchEmps();
      fetchDepts(); // Refresh dept heads
    } catch (e: any) {
      showMsg(e.message, true);
    }
  };

  return (
    <div className="space-y-6">
      {/* Title Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Organization Setup</h2>
          <p className="text-sm text-slate-400">Configure corporate hierarchy, asset specifications, and roles.</p>
        </div>
      </div>

      {msg && (
        <div className={`p-4 rounded-xl border text-sm font-medium ${
          msg.isError ? 'bg-red-500/10 border-red-500/20 text-red-400' : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
        }`}>
          {msg.text}
        </div>
      )}

      {/* Tabs Selector */}
      <div className="flex border-b border-slate-800 space-x-2">
        <button
          onClick={() => setActiveTab('dept')}
          className={`flex items-center gap-2 px-5 py-3 border-b-2 font-medium text-sm transition-all duration-200 ${
            activeTab === 'dept' 
              ? 'border-emerald-500 text-emerald-400' 
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <FolderTree size={16} />
          <span>Departments</span>
        </button>
        <button
          onClick={() => setActiveTab('cat')}
          className={`flex items-center gap-2 px-5 py-3 border-b-2 font-medium text-sm transition-all duration-200 ${
            activeTab === 'cat' 
              ? 'border-emerald-500 text-emerald-400' 
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Building size={16} />
          <span>Asset Categories</span>
        </button>
        <button
          onClick={() => setActiveTab('emp')}
          className={`flex items-center gap-2 px-5 py-3 border-b-2 font-medium text-sm transition-all duration-200 ${
            activeTab === 'emp' 
              ? 'border-emerald-500 text-emerald-400' 
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Users size={16} />
          <span>Employee Directory</span>
        </button>
      </div>

      {/* Tab Contents */}
      <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-6">
        
        {/* DEPARTMENTS TAB */}
        {activeTab === 'dept' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Form */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-slate-200">
                {editingDeptId ? 'Edit Department' : 'Create Department'}
              </h3>
              <form onSubmit={handleSaveDept} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Department Name</label>
                  <input
                    type="text"
                    value={deptName}
                    onChange={(e) => setDeptName(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-800 bg-slate-950 text-slate-100 placeholder-slate-600 focus:outline-none focus:border-emerald-500 text-sm"
                    placeholder="e.g. Engineering"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Parent Department (Hierarchy)</label>
                  <select
                    value={deptParentId}
                    onChange={(e) => setDeptParentId(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-800 bg-slate-950 text-slate-100 focus:outline-none focus:border-emerald-500 text-sm"
                  >
                    <option value="">None (Top Level)</option>
                    {departments.filter(d => d.id !== editingDeptId).map(d => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Department Head</label>
                  <select
                    value={deptHeadId}
                    onChange={(e) => setDeptHeadId(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-800 bg-slate-950 text-slate-100 focus:outline-none focus:border-emerald-500 text-sm"
                  >
                    <option value="">None</option>
                    {employees.map(e => (
                      <option key={e.id} value={e.id}>{e.name} ({e.email})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Status</label>
                  <select
                    value={deptStatus}
                    onChange={(e) => setDeptStatus(e.target.value as Status)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-800 bg-slate-950 text-slate-100 focus:outline-none focus:border-emerald-500 text-sm"
                  >
                    <option value={Status.Active}>Active</option>
                    <option value={Status.Inactive}>Inactive</option>
                  </select>
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="submit"
                    className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-500 text-slate-950 font-semibold hover:bg-emerald-400 text-sm"
                  >
                    {editingDeptId ? 'Update' : 'Create'}
                  </button>
                  {editingDeptId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingDeptId(null);
                        setDeptName('');
                        setDeptParentId('');
                        setDeptHeadId('');
                      }}
                      className="py-2.5 px-4 rounded-xl border border-slate-800 hover:bg-slate-800 text-slate-300 text-sm"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </div>

            {/* List */}
            <div className="lg:col-span-2 space-y-4">
              <h3 className="text-lg font-semibold text-slate-200">Department Hierarchy</h3>
              <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-950/40">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 bg-slate-900/60 text-xs font-semibold uppercase tracking-wider text-slate-400">
                      <th className="px-6 py-3">Department</th>
                      <th className="px-6 py-3">Parent</th>
                      <th className="px-6 py-3">Head</th>
                      <th className="px-6 py-3">Status</th>
                      <th className="px-6 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 text-sm">
                    {departments.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-6 py-10 text-center text-slate-500">No departments configured yet.</td>
                      </tr>
                    ) : (
                      departments.map((dept) => (
                        <tr key={dept.id} className="hover:bg-slate-900/30">
                          <td className="px-6 py-4 font-medium text-slate-200">{dept.name}</td>
                          <td className="px-6 py-4 text-slate-400">{dept.parent?.name || '—'}</td>
                          <td className="px-6 py-4 text-slate-300">{dept.head?.name || 'Unassigned'}</td>
                          <td className="px-6 py-4">
                            <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                              dept.status === Status.Active ? 'bg-emerald-500/10 text-emerald-400' : 'bg-slate-800 text-slate-400'
                            }`}>
                              {dept.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <button
                              onClick={() => {
                                setEditingDeptId(dept.id);
                                setDeptName(dept.name);
                                setDeptParentId(dept.parentId || '');
                                setDeptHeadId(dept.headId || '');
                                setDeptStatus(dept.status);
                              }}
                              className="text-xs text-emerald-400 hover:underline font-semibold"
                            >
                              Edit
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* CATEGORIES TAB */}
        {activeTab === 'cat' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Form */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-slate-200">New Asset Category</h3>
              <form onSubmit={handleSaveCategory} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Category Name</label>
                  <input
                    type="text"
                    value={catName}
                    onChange={(e) => setCatName(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-800 bg-slate-950 text-slate-100 placeholder-slate-600 focus:outline-none focus:border-emerald-500 text-sm"
                    placeholder="e.g. IT Equipment"
                    required
                  />
                </div>

                <div className="border border-slate-800 rounded-xl p-4 space-y-3 bg-slate-950/20">
                  <span className="block text-xs font-bold text-slate-400 uppercase tracking-wider">Dynamic Fields Definition</span>
                  
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={newFieldName}
                      onChange={(e) => setNewFieldName(e.target.value)}
                      className="px-3 py-1.5 rounded-lg border border-slate-800 bg-slate-950 text-slate-100 placeholder-slate-600 text-xs focus:outline-none focus:border-emerald-500"
                      placeholder="Field Name (e.g. Warranty)"
                    />
                    <select
                      value={newFieldType}
                      onChange={(e) => setNewFieldType(e.target.value as any)}
                      className="px-3 py-1.5 rounded-lg border border-slate-800 bg-slate-950 text-slate-100 text-xs focus:outline-none focus:border-emerald-500"
                    >
                      <option value="string">String</option>
                      <option value="number">Number</option>
                      <option value="boolean">Boolean</option>
                      <option value="date">Date</option>
                    </select>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-2 text-xs text-slate-400">
                      <input
                        type="checkbox"
                        checked={newFieldRequired}
                        onChange={(e) => setNewFieldRequired(e.target.checked)}
                        className="rounded border-slate-800 text-emerald-500 focus:ring-0 focus:ring-offset-0 bg-slate-950"
                      />
                      Required field
                    </label>
                    <button
                      type="button"
                      onClick={handleAddField}
                      className="flex items-center gap-1 text-xs py-1 px-3 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold"
                    >
                      <Plus size={12} /> Add Field
                    </button>
                  </div>

                  {customFields.length > 0 && (
                    <div className="pt-2 border-t border-slate-800 space-y-1.5">
                      {customFields.map((f, i) => (
                        <div key={i} className="flex items-center justify-between text-xs p-2 rounded bg-slate-900 border border-slate-800">
                          <span className="text-slate-300 font-medium">
                            {f.name} <span className="text-slate-500 font-normal">({f.type})</span>
                            {f.required && <span className="text-red-500 ml-0.5">*</span>}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveField(i)}
                            className="text-red-400 hover:underline"
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 px-4 rounded-xl bg-emerald-500 text-slate-950 font-semibold hover:bg-emerald-400 text-sm shadow-lg shadow-emerald-500/10"
                >
                  Create Category
                </button>
              </form>
            </div>

            {/* List */}
            <div className="lg:col-span-2 space-y-4">
              <h3 className="text-lg font-semibold text-slate-200">Asset Categories</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {categories.length === 0 ? (
                  <div className="col-span-full border border-slate-800 rounded-xl p-10 text-center text-slate-500 bg-slate-950/40">
                    No asset categories defined.
                  </div>
                ) : (
                  categories.map((cat) => (
                    <div key={cat.id} className="p-5 border border-slate-800 bg-slate-950/40 rounded-xl space-y-3">
                      <span className="block text-md font-semibold text-slate-200">{cat.name}</span>
                      <div className="space-y-1">
                        <span className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Specifications</span>
                        {cat.customFields && (cat.customFields as any[]).length > 0 ? (
                          <div className="flex flex-wrap gap-1.5">
                            {(cat.customFields as any[]).map((f, i) => (
                              <span key={i} className="inline-flex px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-xs text-slate-400">
                                {f.name} ({f.type}){f.required && '*'}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-xs text-slate-500 italic">None defined</span>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* EMPLOYEES TAB */}
        {activeTab === 'emp' && (
          <div className="space-y-6">
            {/* Filter Bar */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <input
                type="text"
                value={empSearch}
                onChange={(e) => setEmpSearch(e.target.value)}
                className="w-full px-4 py-2 rounded-xl border border-slate-800 bg-slate-950 text-slate-100 placeholder-slate-600 focus:outline-none focus:border-emerald-500 text-sm"
                placeholder="Search name or email..."
              />
              <select
                value={empDeptFilter}
                onChange={(e) => setEmpDeptFilter(e.target.value)}
                className="w-full px-4 py-2 rounded-xl border border-slate-800 bg-slate-950 text-slate-100 focus:outline-none focus:border-emerald-500 text-sm"
              >
                <option value="">All Departments</option>
                {departments.map(d => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
              <select
                value={empRoleFilter}
                onChange={(e) => setEmpRoleFilter(e.target.value)}
                className="w-full px-4 py-2 rounded-xl border border-slate-800 bg-slate-950 text-slate-100 focus:outline-none focus:border-emerald-500 text-sm"
              >
                <option value="">All Roles</option>
                {Object.values(Role).map(r => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>

            {/* List */}
            <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-950/40">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-900/60 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    <th className="px-6 py-3">Employee</th>
                    <th className="px-6 py-3">Email</th>
                    <th className="px-6 py-3">Department</th>
                    <th className="px-6 py-3">Current Role</th>
                    <th className="px-6 py-3 text-right">Promote Role (Admin Only)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 text-sm">
                  {employees.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-10 text-center text-slate-500">No employees match filters.</td>
                    </tr>
                  ) : (
                    employees.map((emp) => (
                      <tr key={emp.id} className="hover:bg-slate-900/30">
                        <td className="px-6 py-4 font-medium text-slate-200">{emp.name}</td>
                        <td className="px-6 py-4 text-slate-400">{emp.email}</td>
                        <td className="px-6 py-4 text-slate-300">{emp.department?.name || '—'}</td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            emp.role === Role.Admin ? 'bg-purple-500/10 text-purple-400' :
                            emp.role === Role.AssetManager ? 'bg-blue-500/10 text-blue-400' :
                            emp.role === Role.DepartmentHead ? 'bg-amber-500/10 text-amber-400' : 'bg-slate-800 text-slate-400'
                          }`}>
                            {emp.role === Role.Admin && <ShieldAlert size={10} />}
                            {emp.role === Role.AssetManager && <Award size={10} />}
                            {emp.role}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <select
                            value={emp.role}
                            onChange={(e) => handlePromote(emp.id, e.target.value as Role)}
                            disabled={emp.role === Role.Admin}
                            className="px-2 py-1 text-xs rounded border border-slate-800 bg-slate-950 text-slate-300 focus:outline-none focus:border-emerald-500"
                          >
                            <option value={Role.Employee}>Employee</option>
                            <option value={Role.DepartmentHead}>Department Head</option>
                            <option value={Role.AssetManager}>Asset Manager</option>
                            <option value={Role.Admin} disabled>Admin</option>
                          </select>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
