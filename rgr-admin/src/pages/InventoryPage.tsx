import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus, Edit2, Trash2, Boxes, PackagePlus, Upload, Image as ImageIcon, X } from 'lucide-react'
import { api, getErrorMessage } from '../lib/api'
import { formatINR } from '../lib/format'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { Card, ConfirmDialog, Skeleton, StatusBadge } from '../components/ui'

type CategoryFilter = 'all' | 'camera' | 'lens' | 'accessory'

function resizeImageToDataUrl(file: File, maxDim = 800): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height))
        const w = Math.max(1, Math.round(img.width * scale))
        const h = Math.max(1, Math.round(img.height * scale))
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d')
        if (!ctx) return reject(new Error('Canvas unsupported'))
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, w, h)
        ctx.drawImage(img, 0, 0, w, h)
        resolve(canvas.toDataURL('image/jpeg', 0.85))
      }
      img.onerror = () => reject(new Error('Invalid image file'))
      img.src = String(reader.result)
    }
    reader.onerror = () => reject(new Error('Failed to read image'))
    reader.readAsDataURL(file)
  })
}

export default function InventoryPage() {
  const { admin } = useAuth()
  const { toast } = useToast()
  const qc = useQueryClient()

  const [tab, setTab] = useState<'equipment' | 'bundles'>('equipment')
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all')
  const [includeArchived, setIncludeArchived] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [unitsModalItem, setUnitsModalItem] = useState<any | null>(null)
  const [bundleOpen, setBundleOpen] = useState(false)
  const [editing, setEditing] = useState<any | null>(null)
  const [busy, setBusy] = useState(false)

  // Equipment form
  const [name, setName] = useState('')
  const [type, setType] = useState('camera')
  const [brand, setBrand] = useState('')
  const [model, setModel] = useState('')
  const [dailyRate, setDailyRate] = useState('700')
  const [securityDeposit, setSecurityDeposit] = useState('1000')
  const [totalCount, setTotalCount] = useState('1')
  const [availableCount, setAvailableCount] = useState('1')
  const [status, setStatus] = useState('available')
  const [isVisible, setIsVisible] = useState(true)
  const [isFeatured, setIsFeatured] = useState(false)
  const [imageUrl, setImageUrl] = useState('')
  const [description, setDescription] = useState('')

  // Unit form
  const [assetCode, setAssetCode] = useState('')
  const [serialNumber, setSerialNumber] = useState('')

  // Bundle form
  const [bundleName, setBundleName] = useState('')
  const [bundleRate, setBundleRate] = useState('1200')
  const [bundleDeposit, setBundleDeposit] = useState('1500')
  const [bundleItemIds, setBundleItemIds] = useState<number[]>([])

  const equipQuery = useQuery({
    queryKey: ['admin-inventory', includeArchived],
    queryFn: async () => (await api.get(`/admin/inventory?includeArchived=${includeArchived}`)).data,
  })

  const bundlesQuery = useQuery({
    queryKey: ['admin-bundles'],
    queryFn: async () => (await api.get('/admin/inventory/bundles/list')).data,
  })

  const unitsQuery = useQuery({
    queryKey: ['admin-units', unitsModalItem?.id],
    enabled: Boolean(unitsModalItem),
    queryFn: async () => (await api.get(`/admin/inventory/${unitsModalItem.id}/units`)).data,
  })

  const openAdd = () => {
    setEditing(null)
    setName('')
    setType(categoryFilter === 'all' ? 'camera' : categoryFilter)
    setBrand('')
    setModel('')
    setDailyRate('700')
    setSecurityDeposit('1000')
    setTotalCount('1')
    setAvailableCount('1')
    setStatus('available')
    setIsVisible(true)
    setIsFeatured(false)
    setImageUrl('')
    setDescription('')
    setModalOpen(true)
  }

  const openEdit = (item: any) => {
    setEditing(item)
    setName(item.name)
    setType(item.type)
    setBrand(item.brand || '')
    setModel(item.model)
    setDailyRate(String(item.dailyRate))
    setSecurityDeposit(String(item.securityDeposit || 0))
    setTotalCount(String(item.totalCount))
    setAvailableCount(String(item.availableCount))
    setStatus(item.status)
    setIsVisible(item.isVisible)
    setIsFeatured(item.isFeatured)
    setImageUrl(item.imageUrl || '')
    setDescription(item.description || '')
    setModalOpen(true)
  }

  const handleImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      toast('Please select a JPG, PNG, or WebP image', 'error')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      toast('Image must be under 5MB', 'error')
      return
    }
    try {
      const dataUrl = await resizeImageToDataUrl(file, 800)
      setImageUrl(dataUrl)
      toast('Camera image ready to save', 'success')
    } catch (err) {
      toast(getErrorMessage(err, 'Failed to process image'), 'error')
    }
  }

  const saveEquipment = async () => {
    setBusy(true)
    try {
      const payload = {
        name,
        type,
        category: type,
        brand,
        model,
        dailyRate: Number(dailyRate),
        securityDeposit: Number(securityDeposit),
        totalCount: Number(totalCount),
        availableCount: Number(availableCount),
        status,
        isVisible,
        isFeatured,
        imageUrl: type === 'camera' ? imageUrl.trim() : '',
        description,
      }
      if (editing) {
        await api.put(`/admin/inventory/${editing.id}`, payload)
        toast('Equipment updated & synced', 'success')
      } else {
        await api.post('/admin/inventory', payload)
        toast('Equipment added', 'success')
      }
      setModalOpen(false)
      qc.invalidateQueries({ queryKey: ['admin-inventory'] })
    } catch (err) {
      toast(getErrorMessage(err), 'error')
    } finally {
      setBusy(false)
    }
  }

  const deleteEquipment = async (id: number) => {
    try {
      const res = await api.delete(`/admin/inventory/${id}`)
      toast(res.data?.message || 'Removed', 'info')
      qc.invalidateQueries({ queryKey: ['admin-inventory'] })
    } catch (err) {
      toast(getErrorMessage(err), 'error')
    }
  }

  const addUnit = async () => {
    if (!unitsModalItem || !assetCode.trim()) return
    setBusy(true)
    try {
      await api.post(`/admin/inventory/${unitsModalItem.id}/units`, { assetCode, serialNumber })
      toast('Physical unit added', 'success')
      setAssetCode('')
      setSerialNumber('')
      qc.invalidateQueries({ queryKey: ['admin-units', unitsModalItem.id] })
      qc.invalidateQueries({ queryKey: ['admin-inventory'] })
    } catch (err) {
      toast(getErrorMessage(err), 'error')
    } finally {
      setBusy(false)
    }
  }

  const updateUnitStatus = async (unitId: number, nextStatus: string) => {
    try {
      await api.put(`/admin/inventory/units/${unitId}`, { status: nextStatus })
      toast('Unit status updated', 'success')
      qc.invalidateQueries({ queryKey: ['admin-units', unitsModalItem?.id] })
      qc.invalidateQueries({ queryKey: ['admin-inventory'] })
    } catch (err) {
      toast(getErrorMessage(err), 'error')
    }
  }

  const saveBundle = async () => {
    setBusy(true)
    try {
      await api.post('/admin/inventory/bundles', {
        name: bundleName,
        dailyRate: Number(bundleRate),
        securityDeposit: Number(bundleDeposit),
        items: bundleItemIds.map(equipmentId => ({ equipmentId, quantity: 1 })),
      })
      toast('Rental bundle created', 'success')
      setBundleOpen(false)
      setBundleName('')
      setBundleItemIds([])
      qc.invalidateQueries({ queryKey: ['admin-bundles'] })
    } catch (err) {
      toast(getErrorMessage(err), 'error')
    } finally {
      setBusy(false)
    }
  }

  const allItems = equipQuery.data?.items || []
  const items = allItems.filter((item: any) => {
    const t = String(item.type || '').toLowerCase()
    if (categoryFilter === 'all') return true
    if (categoryFilter === 'camera') return t === 'camera'
    if (categoryFilter === 'lens') return t === 'lens'
    return t !== 'camera' && t !== 'lens'
  })

  const cameraCount = allItems.filter((i: any) => i.type === 'camera').length
  const lensCount = allItems.filter((i: any) => i.type === 'lens').length
  const accCount = allItems.filter((i: any) => i.type !== 'camera' && i.type !== 'lens').length
  const bundles = bundlesQuery.data?.bundles || []

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Equipment & Inventory</h1>
          <p className="text-sm text-[#A1A1AA]">
            Manage cameras, lenses, accessories, camera display photos & rental bundles
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded-xl bg-[#111113] border border-white/10 p-1">
            <button
              type="button"
              onClick={() => setTab('equipment')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                tab === 'equipment' ? 'bg-[#F5B82E] text-[#09090B]' : 'text-[#A1A1AA]'
              }`}
            >
              Equipment ({allItems.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('bundles')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                tab === 'bundles' ? 'bg-[#F5B82E] text-[#09090B]' : 'text-[#A1A1AA]'
              }`}
            >
              Bundles ({bundles.length})
            </button>
          </div>

          {admin?.isOwner && tab === 'equipment' && (
            <button
              type="button"
              onClick={openAdd}
              className="px-3.5 py-2 rounded-xl bg-[#F5B82E] hover:bg-[#E0A820] text-[#09090B] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Add Gear
            </button>
          )}
          {admin?.isOwner && tab === 'bundles' && (
            <button
              type="button"
              onClick={() => setBundleOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-[#F5B82E] hover:bg-[#E0A820] text-[#09090B] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <PackagePlus className="w-4 h-4" /> New Bundle
            </button>
          )}
        </div>
      </div>

      {tab === 'equipment' && (
        <>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ['all', `All (${allItems.length})`],
                  ['camera', `Cameras (${cameraCount})`],
                  ['lens', `Lenses (${lensCount})`],
                  ['accessory', `Accessories (${accCount})`],
                ] as [CategoryFilter, string][]
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setCategoryFilter(key)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-medium cursor-pointer transition-colors ${
                    categoryFilter === key
                      ? 'bg-[#F5B82E] text-[#09090B]'
                      : 'bg-[#111113] text-[#A1A1AA] hover:text-white border border-white/10'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <label className="text-xs text-[#A1A1AA] flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={includeArchived}
                onChange={e => setIncludeArchived(e.target.checked)}
                className="accent-[#F5B82E]"
              />
              Show Archived Items
            </label>
          </div>

          {equipQuery.isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3].map(i => (
                <Skeleton key={i} className="h-44" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {items.map((item: any) => (
                <Card key={item.id} className="p-5 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        {item.type === 'camera' && (
                          <div className="w-14 h-14 rounded-xl bg-white/95 border border-white/10 flex items-center justify-center overflow-hidden shrink-0">
                            {item.imageUrl ? (
                              <img src={item.imageUrl} alt={item.name} className="w-full h-full object-contain p-1" />
                            ) : (
                              <ImageIcon className="w-5 h-5 text-zinc-400" />
                            )}
                          </div>
                        )}
                        <div className="min-w-0">
                          <span className="text-[11px] uppercase tracking-wider text-[#F5B82E] font-semibold">
                            {item.type}
                          </span>
                          <h3 className="text-base font-bold mt-0.5 truncate">{item.name}</h3>
                          <p className="text-xs text-[#A1A1AA] truncate">{item.model}</p>
                        </div>
                      </div>
                      <StatusBadge status={item.isArchived ? 'retired' : item.status} />
                    </div>

                    <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
                      <div className="p-2.5 rounded-xl bg-[#18181B]">
                        <div className="text-[#A1A1AA]">Daily Rate</div>
                        <div className="font-bold text-[#F5B82E] mt-0.5">{formatINR(item.dailyRate)}</div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-[#18181B]">
                        <div className="text-[#A1A1AA]">Deposit</div>
                        <div className="font-bold mt-0.5">{formatINR(item.securityDeposit)}</div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-[#18181B]">
                        <div className="text-[#A1A1AA]">Stock</div>
                        <div className="font-bold mt-0.5 font-mono">{item.availableCount}/{item.totalCount}</div>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-white/[0.06] text-xs">
                    <button
                      type="button"
                      onClick={() => setUnitsModalItem(item)}
                      className="text-[#A1A1AA] hover:text-[#F5B82E] flex items-center gap-1.5 cursor-pointer"
                    >
                      <Boxes className="w-3.5 h-3.5" /> Track Units
                    </button>

                    {admin?.isOwner && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(item)}
                          className="p-1.5 rounded-lg bg-[#18181B] hover:text-[#F5B82E] cursor-pointer"
                          aria-label="Edit equipment"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteEquipment(item.id)}
                          className="p-1.5 rounded-lg bg-[#18181B] hover:text-[#EF4444] cursor-pointer"
                          aria-label="Delete or archive equipment"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </>
      )}

      {tab === 'bundles' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {bundles.length === 0 ? (
            <Card className="col-span-full p-8 text-center text-sm text-[#A1A1AA]">
              No rental bundles created yet. Combine cameras, lenses, and tripods into a discounted kit.
            </Card>
          ) : (
            bundles.map((bundle: any) => (
              <Card key={bundle.id} className="p-5 space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-base font-bold">{bundle.name}</h3>
                    <div className="text-xs text-[#F5B82E] font-semibold mt-0.5">
                      {formatINR(bundle.dailyRate)} / day · Deposit {formatINR(bundle.securityDeposit)}
                    </div>
                  </div>
                  <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-[#18181B] border border-white/10">
                    {bundle.availableSets} sets avail
                  </span>
                </div>
                <ul className="text-xs text-[#A1A1AA] space-y-1">
                  {bundle.items?.map((bi: any) => (
                    <li key={bi.id}>• {bi.quantity}x {bi.equipment_name}</li>
                  ))}
                </ul>
              </Card>
            ))
          )}
        </div>
      )}

      {/* Add/Edit Equipment Modal */}
      <ConfirmDialog
        open={modalOpen}
        title={editing ? `Edit ${editing.name}` : 'Add New Equipment'}
        description="Pricing, stock & camera images synchronize immediately with the customer website."
        confirmLabel={editing ? 'Save Changes' : 'Create Equipment'}
        loading={busy}
        onCancel={() => setModalOpen(false)}
        onConfirm={saveEquipment}
      >
        <div className="space-y-3 text-xs max-h-[65vh] overflow-y-auto pr-1">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[#A1A1AA] mb-1">Name</label>
              <input type="text" value={name} onChange={e => setName(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#18181B] border border-white/10 text-sm" />
            </div>
            <div>
              <label className="block text-[#A1A1AA] mb-1">Category</label>
              <select value={type} onChange={e => setType(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#18181B] border border-white/10 text-sm">
                <option value="camera">Camera</option>
                <option value="lens">Lens</option>
                <option value="tripod">Tripod</option>
                <option value="gimbal">Gimbal</option>
                <option value="lighting">Lighting</option>
                <option value="microphone">Microphone</option>
                <option value="drone">Drone</option>
                <option value="accessory">Accessory</option>
              </select>
            </div>
          </div>

          {type === 'camera' && (
            <div className="p-3 rounded-xl bg-[#18181B] border border-white/10 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-medium text-[#F5B82E]">Camera Display Image (Customer Site)</span>
                {imageUrl && (
                  <button
                    type="button"
                    onClick={() => setImageUrl('')}
                    className="text-[#A1A1AA] hover:text-[#EF4444] flex items-center gap-1 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" /> Remove
                  </button>
                )}
              </div>
              <div className="flex items-center gap-3">
                <div className="w-16 h-16 rounded-xl bg-white border border-white/10 flex items-center justify-center overflow-hidden shrink-0">
                  {imageUrl ? (
                    <img src={imageUrl} alt="Preview" className="w-full h-full object-contain p-1" />
                  ) : (
                    <ImageIcon className="w-6 h-6 text-zinc-400" />
                  )}
                </div>
                <div className="flex-1 space-y-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F5B82E] hover:bg-[#E0A820] text-[#09090B] font-semibold cursor-pointer">
                    <Upload className="w-3.5 h-3.5" /> Upload Photo
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleImageFile}
                      className="hidden"
                    />
                  </label>
                  <input
                    type="text"
                    value={imageUrl.startsWith('data:') ? '' : imageUrl}
                    onChange={e => setImageUrl(e.target.value)}
                    placeholder="Or paste image URL (e.g. /cameras/canon-6d.jpg)"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#09090B] border border-white/10 text-xs"
                  />
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[#A1A1AA] mb-1">Brand</label>
              <input type="text" value={brand} onChange={e => setBrand(e.target.value)} placeholder="Canon / Nikon / Sony" className="w-full px-3 py-2 rounded-xl bg-[#18181B] border border-white/10 text-sm" />
            </div>
            <div>
              <label className="block text-[#A1A1AA] mb-1">Model</label>
              <input type="text" value={model} onChange={e => setModel(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#18181B] border border-white/10 text-sm" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[#A1A1AA] mb-1">Daily Rate (₹)</label>
              <input type="number" value={dailyRate} onChange={e => setDailyRate(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#18181B] border border-white/10 text-sm" />
            </div>
            <div>
              <label className="block text-[#A1A1AA] mb-1">Security Deposit (₹)</label>
              <input type="number" value={securityDeposit} onChange={e => setSecurityDeposit(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#18181B] border border-white/10 text-sm" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-[#A1A1AA] mb-1">Total Stock</label>
              <input type="number" value={totalCount} onChange={e => setTotalCount(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#18181B] border border-white/10 text-sm" />
            </div>
            <div>
              <label className="block text-[#A1A1AA] mb-1">Available</label>
              <input type="number" value={availableCount} onChange={e => setAvailableCount(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#18181B] border border-white/10 text-sm" />
            </div>
            <div>
              <label className="block text-[#A1A1AA] mb-1">Status</label>
              <select value={status} onChange={e => setStatus(e.target.value)} className="w-full px-2.5 py-2 rounded-xl bg-[#18181B] border border-white/10 text-sm">
                <option value="available">Available</option>
                <option value="maintenance">Maintenance</option>
                <option value="reserved">Reserved</option>
              </select>
            </div>
          </div>
          <div className="flex items-center gap-4 pt-1">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={isVisible} onChange={e => setIsVisible(e.target.checked)} className="accent-[#F5B82E]" />
              <span>Visible on Customer Site</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={isFeatured} onChange={e => setIsFeatured(e.target.checked)} className="accent-[#F5B82E]" />
              <span>Featured</span>
            </label>
          </div>
          <textarea rows={2} value={description} onChange={e => setDescription(e.target.value)} placeholder="Specs & description..." className="w-full px-3 py-2 rounded-xl bg-[#18181B] border border-white/10 text-sm" />
        </div>
      </ConfirmDialog>

      {/* Unit-Level Tracking Modal */}
      <ConfirmDialog
        open={Boolean(unitsModalItem)}
        title={`Physical Units — ${unitsModalItem?.name || ''}`}
        description="Track individual serial numbers, condition, and maintenance status."
        confirmLabel="Done"
        onCancel={() => setUnitsModalItem(null)}
        onConfirm={() => setUnitsModalItem(null)}
      >
        <div className="space-y-3 text-xs">
          {admin?.isOwner && (
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Asset ID (e.g. RGR-6D-01)"
                value={assetCode}
                onChange={e => setAssetCode(e.target.value)}
                className="flex-1 px-2.5 py-1.5 rounded-xl bg-[#18181B] border border-white/10"
              />
              <input
                type="text"
                placeholder="Serial #"
                value={serialNumber}
                onChange={e => setSerialNumber(e.target.value)}
                className="w-28 px-2.5 py-1.5 rounded-xl bg-[#18181B] border border-white/10"
              />
              <button
                type="button"
                disabled={busy}
                onClick={addUnit}
                className="px-3 py-1.5 rounded-xl bg-[#F5B82E] text-[#09090B] font-semibold cursor-pointer"
              >
                Add
              </button>
            </div>
          )}

          <div className="max-h-52 overflow-y-auto space-y-2">
            {(unitsQuery.data?.units || []).length === 0 ? (
              <p className="text-[#A1A1AA]">No individual units registered yet.</p>
            ) : (
              unitsQuery.data.units.map((u: any) => (
                <div key={u.id} className="p-2.5 rounded-xl bg-[#18181B] flex items-center justify-between gap-2">
                  <div>
                    <div className="font-mono font-semibold text-[#F5B82E]">{u.asset_code}</div>
                    <div className="text-[#A1A1AA]">SN: {u.serial_number || '—'}</div>
                  </div>
                  <select
                    value={u.status}
                    onChange={e => updateUnitStatus(u.id, e.target.value)}
                    className="px-2 py-1 rounded-lg bg-[#09090B] border border-white/10 text-xs"
                  >
                    <option value="available">Available</option>
                    <option value="rented">Rented</option>
                    <option value="maintenance">Maintenance</option>
                    <option value="damaged">Damaged</option>
                    <option value="retired">Retired</option>
                  </select>
                </div>
              ))
            )}
          </div>
        </div>
      </ConfirmDialog>

      {/* Bundle Builder Modal */}
      <ConfirmDialog
        open={bundleOpen}
        title="Create Rental Bundle"
        description="Bundle availability automatically depends on all included gear."
        confirmLabel="Create Bundle"
        loading={busy}
        onCancel={() => setBundleOpen(false)}
        onConfirm={saveBundle}
      >
        <div className="space-y-3 text-xs">
          <input
            type="text"
            placeholder="Bundle Name (e.g. Wedding Photography Kit)"
            value={bundleName}
            onChange={e => setBundleName(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-[#18181B] border border-white/10 text-sm"
          />
          <div className="grid grid-cols-2 gap-2">
            <input type="number" placeholder="Daily Rate (₹)" value={bundleRate} onChange={e => setBundleRate(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#18181B] border border-white/10 text-sm" />
            <input type="number" placeholder="Deposit (₹)" value={bundleDeposit} onChange={e => setBundleDeposit(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#18181B] border border-white/10 text-sm" />
          </div>
          <div className="max-h-40 overflow-y-auto space-y-1.5 border border-white/10 rounded-xl p-2.5">
            {allItems.map((eq: any) => (
              <label key={eq.id} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={bundleItemIds.includes(eq.id)}
                  onChange={e =>
                    setBundleItemIds(prev =>
                      e.target.checked ? [...prev, eq.id] : prev.filter(x => x !== eq.id)
                    )
                  }
                  className="accent-[#F5B82E]"
                />
                <span>{eq.name} ({eq.availableCount} avail)</span>
              </label>
            ))}
          </div>
        </div>
      </ConfirmDialog>
    </div>
  )
}
