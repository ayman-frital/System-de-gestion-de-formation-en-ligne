import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import ConfirmModal from '../components/ConfirmModal.jsx';
import PageHero from '../components/PageHero.jsx';
import { DashboardLoadError } from '../components/RequestErrorAlert.jsx';
import { getPermissionOrApiMessage, normalizeLoadError } from '../utils/apiErrors.js';

function LoadingBlock({ message = 'Loading…' }) {
  return (
    <div className="state-loading min-h-[88px]">
      <p>{message}</p>
    </div>
  );
}

export default function AdminCategories() {
  const toast = useToast();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editingCategoryId, setEditingCategoryId] = useState(null);
  const [showCreateCategory, setShowCreateCategory] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState({ open: false, id: null, name: '', type: null });
  const [subcategoryForm, setSubcategoryForm] = useState({ show: false, categoryId: '', editingId: null });

  const fetchCategories = useCallback(async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await api.get('/api/categories');
      setCategories(res.data?.categories ?? []);
    } catch (err) {
      setError(normalizeLoadError(err, 'Failed to load categories'));
      setCategories([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    const form = e.target;
    const name = form.name?.value?.trim();
    const slug = form.slug?.value?.trim().toLowerCase();
    const description = form.description?.value?.trim() || '';
    if (!name || !slug) {
      toast.error('Name and slug are required');
      return;
    }
    try {
      await api.post('/api/categories', { name, slug, description });
      toast.success('Category created');
      setShowCreateCategory(false);
      fetchCategories();
    } catch (err) {
      toast.error(getPermissionOrApiMessage(err, 'Failed to create'));
    }
  };

  const handleUpdateCategory = async (e) => {
    e.preventDefault();
    const form = e.target;
    const id = form.dataset?.id;
    if (!id) return;
    const name = form.name?.value?.trim();
    const slug = form.slug?.value?.trim().toLowerCase();
    const description = form.description?.value?.trim() || '';
    if (!name || !slug) {
      toast.error('Name and slug are required');
      return;
    }
    try {
      await api.put(`/api/categories/${id}`, { name, slug, description });
      toast.success('Category updated');
      setEditingCategoryId(null);
      fetchCategories();
    } catch (err) {
      toast.error(getPermissionOrApiMessage(err, 'Failed to update'));
    }
  };

  const handleDeleteCategory = async () => {
    if (!deleteConfirm.id || deleteConfirm.type !== 'category') return;
    try {
      await api.delete(`/api/categories/${deleteConfirm.id}`);
      toast.success('Category deleted');
      setDeleteConfirm({ open: false, id: null, name: '', type: null });
      fetchCategories();
    } catch (err) {
      toast.error(getPermissionOrApiMessage(err, 'Failed to delete'));
    }
  };

  const handleCreateSubcategory = async (e) => {
    e.preventDefault();
    const form = e.target;
    const name = form.name?.value?.trim();
    const slug = form.slug?.value?.trim().toLowerCase();
    const categoryId = subcategoryForm.categoryId;
    const description = form.description?.value?.trim() || '';
    if (!name || !slug || !categoryId) {
      toast.error('Name, slug, and category are required');
      return;
    }
    try {
      await api.post('/api/subcategories', { name, slug, categoryId, description });
      toast.success('Subcategory created');
      setSubcategoryForm({ show: false, categoryId: '', editingId: null });
      fetchCategories();
    } catch (err) {
      toast.error(getPermissionOrApiMessage(err, 'Failed to create'));
    }
  };

  const handleUpdateSubcategory = async (e) => {
    e.preventDefault();
    const form = e.target;
    const id = form.dataset?.id;
    if (!id) return;
    const name = form.name?.value?.trim();
    const slug = form.slug?.value?.trim().toLowerCase();
    const description = form.description?.value?.trim() || '';
    if (!name || !slug) {
      toast.error('Name and slug are required');
      return;
    }
    try {
      await api.put(`/api/subcategories/${id}`, { name, slug, description });
      toast.success('Subcategory updated');
      setSubcategoryForm({ show: false, categoryId: '', editingId: null });
      fetchCategories();
    } catch (err) {
      toast.error(getPermissionOrApiMessage(err, 'Failed to update'));
    }
  };

  const handleDeleteSubcategory = async () => {
    if (!deleteConfirm.id || deleteConfirm.type !== 'subcategory') return;
    try {
      await api.delete(`/api/subcategories/${deleteConfirm.id}`);
      toast.success('Subcategory deleted');
      setDeleteConfirm({ open: false, id: null, name: '', type: null });
      fetchCategories();
    } catch (err) {
      toast.error(getPermissionOrApiMessage(err, 'Failed to delete'));
    }
  };

  return (
    <div className="page-section space-y-6">
      <PageHero
        variant="compact"
        overlayVariant="indigo"
        align="left"
        className="rounded-3xl shadow-none"
        title="Categories & subcategories"
        subtitle="Manage domains and subcategories. Courses are linked to one category and one subcategory."
      />

      {loading && <LoadingBlock message="Loading categories…" />}
      {error && <DashboardLoadError error={error} onRetry={fetchCategories} />}

      {!loading && !error && (
        <>
          <section>
            <div className="flex items-center justify-between gap-4 mb-4">
              <h3 className="section-heading">Categories</h3>
              <button
                type="button"
                onClick={() => {
                  setShowCreateCategory(true);
                  setEditingCategoryId(null);
                }}
                className="btn-primary btn-sm"
              >
                Add category
              </button>
            </div>

            {showCreateCategory && (
              <div className="surface-muted mb-6 p-5">
                <h4 className="mb-3 text-sm font-semibold text-slate-900">New category</h4>
                <form onSubmit={handleCreateCategory} className="max-w-md space-y-3">
                  <div>
                    <label className="form-label mb-0.5">Name</label>
                    <input
                      name="name"
                      type="text"
                      required
                      placeholder="e.g. Development"
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="form-label mb-0.5">Slug (URL)</label>
                    <input
                      name="slug"
                      type="text"
                      required
                      placeholder="e.g. development"
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="form-label mb-0.5">Description (optional)</label>
                    <textarea
                      name="description"
                      rows={2}
                      placeholder="Short description"
                      className="textarea-field min-h-[4.5rem]"
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button type="submit" className="btn-primary btn-sm">
                      Create
                    </button>
                    <button type="button" onClick={() => setShowCreateCategory(false)} className="btn-secondary btn-sm">
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            )}

            {categories.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">
                  <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.6} d="M4 7h16M4 12h16M4 17h16" />
                  </svg>
                </div>
                <p className="font-semibold text-slate-900">No categories yet</p>
                <p className="mt-1 text-sm text-slate-500">Create your first category to organize courses.</p>
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateCategory(true);
                    setEditingCategoryId(null);
                  }}
                  className="btn-primary mt-4"
                >
                  Add first category
                </button>
              </div>
            ) : (
              <div className="table-shell">
                <div className="max-h-[62vh] table-scroll overflow-y-auto">
                <table className="table-base">
                  <thead className="table-head">
                    <tr>
                      <th className="table-th">Name</th>
                      <th className="table-th">Slug</th>
                      <th className="table-th">Courses</th>
                      <th className="table-th">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white">
                    {categories.map((cat) => (
                    <React.Fragment key={cat._id}>
                      <tr className="table-row-hover">
                        {editingCategoryId === cat._id ? (
                          <td colSpan={4} className="px-4 py-3">
                            <form data-id={cat._id} onSubmit={handleUpdateCategory} className="flex flex-wrap items-end gap-3">
                              <div>
                                <label className="block text-xs text-slate-600 mb-0.5">Name</label>
                                <input name="name" type="text" defaultValue={cat.name} className="w-40 rounded border border-slate-300 px-2 py-1.5 text-sm" />
                              </div>
                              <div>
                                <label className="block text-xs text-slate-600 mb-0.5">Slug</label>
                                <input name="slug" type="text" defaultValue={cat.slug} className="w-32 rounded border border-slate-300 px-2 py-1.5 text-sm" />
                              </div>
                              <div>
                                <label className="block text-xs text-slate-600 mb-0.5">Description</label>
                                <input name="description" type="text" defaultValue={cat.description} className="w-48 rounded border border-slate-300 px-2 py-1.5 text-sm" />
                              </div>
                              <button type="submit" className="rounded bg-indigo-600 px-3 py-1.5 text-xs text-white hover:bg-indigo-700">Save</button>
                              <button type="button" onClick={() => setEditingCategoryId(null)} className="rounded border border-slate-300 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50">Cancel</button>
                            </form>
                          </td>
                        ) : (
                          <>
                            <td className="table-td font-medium text-slate-900">{cat.name}</td>
                            <td className="table-td text-slate-600">{cat.slug}</td>
                            <td className="table-td text-slate-600">{cat.courseCount ?? 0}</td>
                            <td className="table-td">
                              <button type="button" onClick={() => { setEditingCategoryId(cat._id); setShowCreateCategory(false); }} className="btn-secondary btn-sm mr-1">Edit</button>
                              <button type="button" onClick={() => setDeleteConfirm({ open: true, id: cat._id, name: cat.name, type: 'category' })} className="btn-danger btn-sm">Delete</button>
                              <button type="button" onClick={() => setSubcategoryForm({ show: true, categoryId: cat._id, editingId: null })} className="btn-secondary btn-sm ml-1">+ Sub</button>
                            </td>
                          </>
                        )}
                      </tr>
                      {(cat.subcategories?.length > 0 || subcategoryForm.categoryId === cat._id || (subcategoryForm.editingId && cat.subcategories?.some((s) => s._id === subcategoryForm.editingId))) && (
                        <tr>
                          <td colSpan={4} className="bg-slate-50/50 px-4 py-2">
                            <div className="pl-6 space-y-2">
                              {subcategoryForm.show && subcategoryForm.categoryId === cat._id && !subcategoryForm.editingId && (
                                <form onSubmit={handleCreateSubcategory} className="flex flex-wrap items-end gap-3 py-2">
                                  <div>
                                    <label className="block text-xs text-slate-600 mb-0.5">Subcategory name</label>
                                    <input name="name" type="text" required placeholder="e.g. Web" className="w-36 rounded border border-slate-300 px-2 py-1.5 text-sm" />
                                  </div>
                                  <div>
                                    <label className="block text-xs text-slate-600 mb-0.5">Slug</label>
                                    <input name="slug" type="text" required placeholder="e.g. web" className="w-28 rounded border border-slate-300 px-2 py-1.5 text-sm" />
                                  </div>
                                  <div>
                                    <label className="block text-xs text-slate-600 mb-0.5">Description</label>
                                    <input name="description" type="text" placeholder="Optional" className="w-40 rounded border border-slate-300 px-2 py-1.5 text-sm" />
                                  </div>
                                  <button type="submit" className="rounded bg-indigo-600 px-3 py-1.5 text-xs text-white hover:bg-indigo-700">Add</button>
                                  <button type="button" onClick={() => setSubcategoryForm({ show: false, categoryId: '', editingId: null })} className="rounded border border-slate-300 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50">Cancel</button>
                                </form>
                              )}
                              {cat.subcategories?.map((sub) => (
                                subcategoryForm.editingId === sub._id ? (
                                  <form key={sub._id} data-id={sub._id} onSubmit={handleUpdateSubcategory} className="flex flex-wrap items-end gap-3 py-1">
                                    <input name="name" type="text" defaultValue={sub.name} className="w-36 rounded border border-slate-300 px-2 py-1.5 text-sm" />
                                    <input name="slug" type="text" defaultValue={sub.slug} className="w-28 rounded border border-slate-300 px-2 py-1.5 text-sm" />
                                    <input name="description" type="text" defaultValue={sub.description} className="w-40 rounded border border-slate-300 px-2 py-1.5 text-sm" />
                                    <button type="submit" className="rounded bg-indigo-600 px-2 py-1.5 text-xs text-white hover:bg-indigo-700">Save</button>
                                    <button type="button" onClick={() => setSubcategoryForm((p) => ({ ...p, editingId: null }))} className="rounded border border-slate-300 px-2 py-1.5 text-xs text-slate-700 hover:bg-slate-50">Cancel</button>
                                  </form>
                                ) : (
                                  <div key={sub._id} className="flex items-center gap-2 text-sm">
                                    <span className="font-medium text-slate-800">{sub.name}</span>
                                    <span className="text-slate-500">({sub.slug})</span>
                                    <span className="badge-neutral">Courses: {sub.courseCount ?? 0}</span>
                                    <button type="button" onClick={() => setSubcategoryForm({ show: true, categoryId: cat._id, editingId: sub._id })} className="rounded border border-slate-300 px-1.5 py-0.5 text-xs text-slate-600 hover:bg-slate-100">Edit</button>
                                    <button type="button" onClick={() => setDeleteConfirm({ open: true, id: sub._id, name: sub.name, type: 'subcategory' })} className="rounded border border-red-200 px-1.5 py-0.5 text-xs text-red-600 hover:bg-red-50">Delete</button>
                                  </div>
                                )
                              ))}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                    ))}
                  </tbody>
                </table>
                </div>
              </div>
            )}
          </section>
        </>
      )}

      <ConfirmModal
        open={deleteConfirm.open}
        title={`Delete ${deleteConfirm.type === 'subcategory' ? 'subcategory' : 'category'}?`}
        message={`Delete "${deleteConfirm.name}"? This cannot be undone.${deleteConfirm.type === 'category' ? ' Delete or move subcategories first.' : ''}`}
        confirmLabel="Delete"
        variant="danger"
        onConfirm={deleteConfirm.type === 'category' ? handleDeleteCategory : handleDeleteSubcategory}
        onCancel={() => setDeleteConfirm({ open: false, id: null, name: '', type: null })}
      />
    </div>
  );
}
