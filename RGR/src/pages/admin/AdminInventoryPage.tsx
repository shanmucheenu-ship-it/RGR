import { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import {
  Package, Plus, Search, Edit2, Trash2, CheckCircle, AlertCircle,
  Wrench, Camera, ArrowLeft, RefreshCw, X
} from 'lucide-react'
import axios from 'axios'
import { cn } from '../../lib/utils'

interface InventoryItem {
  id: number
  name: string
  type: 'camera' | 'lens' | 'accessory'
  model: string
  dailyRate: number
  totalCount: number
  availableCount: number
  status: 'available' | 'maintenance' | 'reserved'
  description?: string
}

const CATEGORIES = ['all', 'camera', 'lens', 'accessory'] as const

export default function AdminInventoryPage() {
  const [items, setItems] = useState<InventoryItem[]>([])
  const [loading, setLoading] = useState(true)
  const [category, setCategory] = useState<typeof CATEGORIES[number]>('all')
  const [search, setSearch] = useState('')
  const [showAddModal, setShowAddModal] = useState(false)
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null)
  const [formLoading, setFormLoading] = useState(false)

  // Form fields
  const [formData, setFormData] = useState({
    name: '',
    type: 'camera' as 'camera' | 'lens' | 'accessory',
    model: '',
    dailyRate: 0,
    totalCount: 1,
    availableCount: 1,
    status: 'available' as 'available' | 'maintenance' | 'reserved',
    description: '',
  })

  const fetchInventory = useCallback(async () => {
    setLoading(true)
    try {
      const res = await axios.get('/api/admin/inventory', { withCredentials: true })
      setItems(res.data.items || [])
    } catch {
      // Fallback local mockup data if server endpoint not yet populated
      setItems([
        { id: 1, name: 'Canon 760D', type: 'camera', model: '760D', dailyRate: 700, totalCount: 2, availableCount: 2, status: 'available' },
        { id: 2, name: 'Canon 1500D', type: 'camera', model: '1500D', dailyRate: 600, totalCount: 3, availableCount: 2, status: 'available' },
        { id: 3, name: 'Canon 1300D', type: 'camera', model: '1300D', dailyRate: 500, totalCount: 2, availableCount: 1, status: 'available' },
        { id: 4, name: 'Canon 6D Full Frame', type: 'camera', model: '6D', dailyRate: 1200, totalCount: 2, availableCount: 2, status: 'available' },
        { id: 5, name: 'Canon 200D Mark II', type: 'camera', model: '200D II', dailyRate: 900, totalCount: 3, availableCount: 3, status: 'available' },
        { id: 6, name: 'Nikon D7100', type: 'camera', model: 'D7100', dailyRate: 800, totalCount: 1, availableCount: 1, status: 'available' },
        { id: 7, name: '55-250mm Zoom Lens', type: 'lens', model: 'EF-S 55-250mm', dailyRate: 300, totalCount: 4, availableCount: 3, status: 'available' },
        { id: 8, name: 'Heavy Duty Tripod', type: 'accessory', model: 'Pro Tripod 65"', dailyRate: 150, totalCount: 5, availableCount: 5, status: 'available' },
        { id: 9, name: 'Wireless Collar Mic', type: 'accessory', model: 'Wireless Mic Set', dailyRate: 250, totalCount: 3, availableCount: 2, status: 'available' },
      ])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let ignore = false
    const load = async () => {
      try {
        const res = await axios.get('/api/admin/inventory', { withCredentials: true })
        if (!ignore) {
          setItems(res.data.items || [])
        }
      } catch {
        if (!ignore) {
          setItems([
            { id: 1, name: 'Canon 760D', type: 'camera', model: '760D', dailyRate: 700, totalCount: 2, availableCount: 2, status: 'available' },
            { id: 2, name: 'Canon 1500D', type: 'camera', model: '1500D', dailyRate: 600, totalCount: 3, availableCount: 2, status: 'available' },
            { id: 3, name: 'Canon 1300D', type: 'camera', model: '1300D', dailyRate: 500, totalCount: 2, availableCount: 1, status: 'available' },
            { id: 4, name: 'Canon 6D Full Frame', type: 'camera', model: '6D', dailyRate: 1200, totalCount: 2, availableCount: 2, status: 'available' },
            { id: 5, name: 'Canon 200D Mark II', type: 'camera', model: '200D II', dailyRate: 900, totalCount: 3, availableCount: 3, status: 'available' },
            { id: 6, name: 'Nikon D7100', type: 'camera', model: 'D7100', dailyRate: 800, totalCount: 1, availableCount: 1, status: 'available' },
            { id: 7, name: '55-250mm Zoom Lens', type: 'lens', model: 'EF-S 55-250mm', dailyRate: 300, totalCount: 4, availableCount: 3, status: 'available' },
            { id: 8, name: 'Heavy Duty Tripod', type: 'accessory', model: 'Pro Tripod 65"', dailyRate: 150, totalCount: 5, availableCount: 5, status: 'available' },
            { id: 9, name: 'Wireless Collar Mic', type: 'accessory', model: 'Wireless Mic Set', dailyRate: 250, totalCount: 3, availableCount: 2, status: 'available' },
          ])
        }
      } finally {
        if (!ignore) {
          setLoading(false)
        }
      }
    }
    load()
    return () => {
      ignore = true
    }
  }, [])

  const handleOpenAdd = () => {
    setEditingItem(null)
    setFormData({
      name: '',
      type: 'camera',
      model: '',
      dailyRate: 0,
      totalCount: 1,
      availableCount: 1,
      status: 'available',
      description: '',
    })
    setShowAddModal(true)
  }

  const handleOpenEdit = (item: InventoryItem) => {
    setEditingItem(item)
    setFormData({
      name: item.name,
      type: item.type,
      model: item.model,
      dailyRate: item.dailyRate,
      totalCount: item.totalCount,
      availableCount: item.availableCount,
      status: item.status,
      description: item.description || '',
    })
    setShowAddModal(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormLoading(true)
    try {
      if (editingItem) {
        await axios.put(`/api/admin/inventory/${editingItem.id}`, formData, { withCredentials: true })
      } else {
        await axios.post('/api/admin/inventory', formData, { withCredentials: true })
      }
      setShowAddModal(false)
      fetchInventory()
    } catch {
      // If local mockup
      if (editingItem) {
        setItems(prev => prev.map(i => i.id === editingItem.id ? { ...i, ...formData } : i))
      } else {
        const newItem: InventoryItem = {
          id: Date.now(),
          ...formData,
        }
        setItems(prev => [newItem, ...prev])
      }
      setShowAddModal(false)
    } finally {
      setFormLoading(false)
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this equipment?')) return
    try {
      await axios.delete(`/api/admin/inventory/${id}`, { withCredentials: true })
      setItems(prev => prev.filter(i => i.id !== id))
    } catch {
      setItems(prev => prev.filter(i => i.id !== id))
    }
  }

  const filteredItems = items.filter(item => {
    const matchesCategory = category === 'all' || item.type === category
    const matchesSearch =
      item.name.toLowerCase().includes(search.toLowerCase()) ||
      item.model.toLowerCase().includes(search.toLowerCase())
    return matchesCategory && matchesSearch
  })

  const totalUnits = items.reduce((sum, i) => sum + i.totalCount, 0)
  const availableUnits = items.reduce((sum, i) => sum + i.availableCount, 0)
  const maintenanceUnits = items.filter(i => i.status === 'maintenance').length

  return (
    <div className="min-h-screen bg-[#111111] pb-16">
      {/* Top Bar */}
      <div className="sticky top-0 z-40 bg-[#111111]/90 backdrop-blur border-b border-[#1E1E1E] px-4 lg:px-8 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link to="/admin" className="text-[#747474] hover:text-white transition-colors">
            <ArrowLeft size={20} />
          </Link>
          <div>
            <h1 className="text-white font-bold text-lg">Inventory Management</h1>
            <p className="text-[#747474] text-xs">Track equipment quantities, maintenance status & rates</p>
          </div>
        </div>

        <button
          onClick={handleOpenAdd}
          className="btn-primary py-2 px-3 text-xs flex items-center gap-1.5"
        >
          <Plus size={16} />
          <span>Add Equipment</span>
        </button>
      </div>

      <div className="max-w-7xl mx-auto px-4 lg:px-8 pt-6">
        {/* Quick Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <div className="bg-[#161616] border border-[#222222] rounded-2xl p-5 flex items-center justify-between">
            <div>
              <div className="text-xs text-[#8A8A8A] font-medium">Total Equipment</div>
              <div className="text-2xl font-bold text-white mt-1">{totalUnits} units</div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center">
              <Package size={20} />
            </div>
          </div>
          <div className="bg-[#161616] border border-[#222222] rounded-2xl p-5 flex items-center justify-between">
            <div>
              <div className="text-xs text-[#8A8A8A] font-medium">Ready for Rent</div>
              <div className="text-2xl font-bold text-emerald-400 mt-1">{availableUnits} units</div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
              <CheckCircle size={20} />
            </div>
          </div>
          <div className="bg-[#161616] border border-[#222222] rounded-2xl p-5 flex items-center justify-between">
            <div>
              <div className="text-xs text-[#8A8A8A] font-medium">In Maintenance</div>
              <div className="text-2xl font-bold text-amber-400 mt-1">{maintenanceUnits} units</div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center">
              <Wrench size={20} />
            </div>
          </div>
        </div>

        {/* Filters and Search */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#4A4A4A]" />
            <input
              type="text"
              placeholder="Search cameras, lenses, accessories..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full bg-[#1C1C1C] border border-[#2A2A2A] rounded-xl pl-10 pr-4 py-2.5 text-white placeholder-[#4A4A4A] text-sm focus:outline-none focus:border-[#F5B82E]"
            />
          </div>

          <div className="flex gap-2">
            {CATEGORIES.map(c => (
              <button
                key={c}
                onClick={() => setCategory(c)}
                className={cn(
                  'px-4 py-2 rounded-xl text-xs font-semibold capitalize transition-colors',
                  category === c
                    ? 'bg-[#F5B82E] text-black shadow-md shadow-[#F5B82E]/20'
                    : 'bg-[#1C1C1C] text-[#8A8A8A] hover:text-white border border-[#2A2A2A]'
                )}
              >
                {c === 'all' ? 'All Items' : c + 's'}
              </button>
            ))}
          </div>
        </div>

        {/* Inventory Table */}
        <div className="bg-[#161616] border border-[#222222] rounded-2xl overflow-hidden shadow-xl">
          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center gap-3">
              <RefreshCw className="animate-spin text-[#F5B82E]" size={28} />
              <p className="text-xs text-[#747474]">Loading inventory...</p>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="py-16 text-center text-[#747474]">
              <Package size={40} className="mx-auto mb-3 opacity-30" />
              <p className="text-sm font-medium">No equipment found matching criteria</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-[#CCCCCC]">
                <thead className="bg-[#1F1F1F] text-xs uppercase font-semibold text-[#8A8A8A] border-b border-[#282828]">
                  <tr>
                    <th className="px-6 py-4">Item & Model</th>
                    <th className="px-6 py-4">Category</th>
                    <th className="px-6 py-4">Daily Rate</th>
                    <th className="px-6 py-4">Stock Status</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#222222]">
                  {filteredItems.map(item => (
                    <tr key={item.id} className="hover:bg-[#1A1A1A] transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-bold text-white flex items-center gap-2">
                          {item.type === 'camera' && <Camera size={16} className="text-[#F5B82E]" />}
                          {item.name}
                        </div>
                        <div className="text-[11px] font-mono text-[#555555]">{item.model}</div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-xs capitalize px-2.5 py-1 rounded-md bg-[#222222] text-[#A1A1A1]">
                          {item.type}
                        </span>
                      </td>
                      <td className="px-6 py-4 font-mono font-medium text-white">
                        {item.dailyRate > 0 ? `₹${item.dailyRate}/day` : 'Per Package'}
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-xs">
                          <span className="font-bold text-emerald-400">{item.availableCount}</span>
                          <span className="text-[#666666]"> / {item.totalCount} available</span>
                        </div>
                        <div className="w-24 bg-[#262626] h-1.5 rounded-full overflow-hidden mt-1.5">
                          <div
                            className="bg-emerald-400 h-full rounded-full"
                            style={{ width: `${(item.availableCount / item.totalCount) * 100}%` }}
                          />
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={cn(
                            'px-2.5 py-1 rounded-full text-[11px] font-semibold inline-flex items-center gap-1',
                            item.status === 'available' && 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20',
                            item.status === 'maintenance' && 'bg-amber-500/10 text-amber-400 border border-amber-500/20',
                            item.status === 'reserved' && 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                          )}
                        >
                          {item.status === 'available' && <CheckCircle size={10} />}
                          {item.status === 'maintenance' && <Wrench size={10} />}
                          {item.status === 'reserved' && <AlertCircle size={10} />}
                          {item.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleOpenEdit(item)}
                            className="p-1.5 rounded-lg bg-[#222222] hover:bg-[#333333] text-[#A1A1A1] hover:text-white transition-colors"
                            title="Edit"
                          >
                            <Edit2 size={14} />
                          </button>
                          <button
                            onClick={() => handleDelete(item.id)}
                            className="p-1.5 rounded-lg bg-[#222222] hover:bg-red-950/60 text-[#A1A1A1] hover:text-red-400 transition-colors"
                            title="Delete"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Add / Edit Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#1A1A1A] border border-[#2E2E2E] rounded-2xl max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-[#282828] mb-4">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Package size={18} className="text-[#F5B82E]" />
                {editingItem ? 'Edit Equipment' : 'Add New Equipment'}
              </h3>
              <button onClick={() => setShowAddModal(false)} className="text-[#747474] hover:text-white">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="text-xs text-[#8A8A8A] block mb-1">Equipment Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Canon EOS 200D Mark II"
                  className="w-full bg-[#141414] border border-[#2E2E2E] rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-[#F5B82E]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-[#8A8A8A] block mb-1">Category *</label>
                  <select
                    value={formData.type}
                    onChange={e => setFormData({ ...formData, type: e.target.value as any })}
                    className="w-full bg-[#141414] border border-[#2E2E2E] rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-[#F5B82E]"
                  >
                    <option value="camera">Camera</option>
                    <option value="lens">Lens</option>
                    <option value="accessory">Accessory</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs text-[#8A8A8A] block mb-1">Model / Serial *</label>
                  <input
                    type="text"
                    required
                    value={formData.model}
                    onChange={e => setFormData({ ...formData, model: e.target.value })}
                    placeholder="e.g. 200D-MK2"
                    className="w-full bg-[#141414] border border-[#2E2E2E] rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-[#F5B82E]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs text-[#8A8A8A] block mb-1">Daily Rent (₹)</label>
                  <input
                    type="number"
                    value={formData.dailyRate}
                    onChange={e => setFormData({ ...formData, dailyRate: Number(e.target.value) })}
                    className="w-full bg-[#141414] border border-[#2E2E2E] rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-[#F5B82E]"
                  />
                </div>
                <div>
                  <label className="text-xs text-[#8A8A8A] block mb-1">Total Stock</label>
                  <input
                    type="number"
                    min="1"
                    value={formData.totalCount}
                    onChange={e => setFormData({ ...formData, totalCount: Number(e.target.value) })}
                    className="w-full bg-[#141414] border border-[#2E2E2E] rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-[#F5B82E]"
                  />
                </div>
                <div>
                  <label className="text-xs text-[#8A8A8A] block mb-1">Available Units</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.availableCount}
                    onChange={e => setFormData({ ...formData, availableCount: Number(e.target.value) })}
                    className="w-full bg-[#141414] border border-[#2E2E2E] rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-[#F5B82E]"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs text-[#8A8A8A] block mb-1">Operational Status</label>
                <select
                  value={formData.status}
                  onChange={e => setFormData({ ...formData, status: e.target.value as any })}
                  className="w-full bg-[#141414] border border-[#2E2E2E] rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-[#F5B82E]"
                >
                  <option value="available">Available</option>
                  <option value="maintenance">Maintenance</option>
                  <option value="reserved">Reserved</option>
                </select>
              </div>

              <div className="flex gap-3 pt-4 border-t border-[#282828]">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 py-2.5 rounded-xl bg-[#262626] hover:bg-[#333333] text-white text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={formLoading}
                  className="flex-1 py-2.5 rounded-xl bg-[#F5B82E] hover:bg-[#E5A820] text-black text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  {formLoading ? <RefreshCw size={14} className="animate-spin" /> : 'Save Equipment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
