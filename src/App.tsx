import { useEffect, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import {
  AlertTriangle, Bell, Box, Building2, CalendarClock, ChevronDown, ChevronLeft,
  ChevronRight, CircleHelp, Download, FileSpreadsheet, FileText, Gauge, LayoutDashboard, MapPin,
  Menu, MoreHorizontal, Network, PackageCheck, Plus, Search, Settings,
  Eye, RotateCcw, ShieldCheck, UploadCloud, Users, X,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { generateDummyDevices } from './dummyData'
import type { Device, DeviceStatus } from './dummyData'
import './App.css'

type Page = 'Dashboard' | 'Inventaris Perangkat' | 'Layanan & SID' | 'Kontrak' | 'Mitra' | 'Pelanggan & Lokasi' | 'Pengembalian' | 'Laporan' | 'Audit Trail' | 'Pengaturan'
type NavGroup = { title: string; items: Array<{ label: Page; icon: LucideIcon }> }
type BulkResult = { row: number; device?: Device; error?: string }
type AppSettings = { organizationName: string; reminderDays: number; pageSize: number; emailNotifications: boolean }
type RelationDetail = { title: string; subtitle: string; devices: Device[] }

const navGroups: NavGroup[] = [
  { title: 'UTAMA', items: [{ label: 'Dashboard', icon: LayoutDashboard }, { label: 'Inventaris Perangkat', icon: Box }, { label: 'Layanan & SID', icon: Network }] },
  { title: 'PENGELOLAAN', items: [{ label: 'Kontrak', icon: FileText }, { label: 'Mitra', icon: Users }, { label: 'Pelanggan & Lokasi', icon: Building2 }] },
  { title: 'MONITORING', items: [{ label: 'Pengembalian', icon: PackageCheck }, { label: 'Laporan', icon: Gauge }, { label: 'Audit Trail', icon: ShieldCheck }] },
]

const statusClass: Record<DeviceStatus, string> = { Aktif: 'success', 'Perlu Tindakan': 'danger', 'Dalam Pengiriman': 'info' }
const pageDescriptions: Record<Page, string> = {
  Dashboard: 'Pantau perangkat milik mitra yang terpasang di seluruh layanan enterprise.',
  'Inventaris Perangkat': 'Kelola unit fisik, serial number, penempatan, dan status perangkat.',
  'Layanan & SID': 'Lihat hubungan layanan mitra, SID, pelanggan, dan jumlah perangkat.',
  Kontrak: 'Pantau cakupan kontrak, mitra, periode, dan nilai sewa perangkat.',
  Mitra: 'Kelola mitra pemilik perangkat dan portofolio perangkat aktifnya.',
  'Pelanggan & Lokasi': 'Lacak penempatan perangkat berdasarkan pelanggan dan site instalasi.',
  Pengembalian: 'Tindak lanjuti perangkat yang harus dicabut atau dikembalikan kepada mitra.',
  Laporan: 'Ringkasan komposisi inventaris dan biaya sewa perangkat.',
  'Audit Trail': 'Riwayat aktivitas dan perubahan data inventaris perangkat mitra.',
  Pengaturan: 'Atur identitas organisasi, notifikasi, dan preferensi tampilan PILAR.',
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(value)
}

function App() {
  const [devices, setDevices] = useState<Device[]>(() => {
    const saved = localStorage.getItem('pilar-devices-v3')
    return saved ? JSON.parse(saved) : generateDummyDevices(300)
  })
  const [page, setPage] = useState<Page>('Dashboard')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('Semua Status')
  const [partnerFilter, setPartnerFilter] = useState('Semua Mitra')
  const [typeFilter, setTypeFilter] = useState('Semua Jenis')
  const [currentPage, setCurrentPage] = useState(1)
  const [showModal, setShowModal] = useState(false)
  const [showBulkModal, setShowBulkModal] = useState(false)
  const [bulkFileName, setBulkFileName] = useState('')
  const [bulkResults, setBulkResults] = useState<BulkResult[]>([])
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [toast, setToast] = useState('')
  const [actionDevice, setActionDevice] = useState<Device | null>(null)
  const [detailDevice, setDetailDevice] = useState<Device | null>(null)
  const [relationDetail, setRelationDetail] = useState<RelationDetail | null>(null)
  const [showUserMenu, setShowUserMenu] = useState(false)
  const [settings, setSettings] = useState<AppSettings>(() => {
    const saved = localStorage.getItem('pilar-settings')
    return saved ? JSON.parse(saved) : { organizationName: 'Enterprise Service Division', reminderDays: 60, pageSize: 12, emailNotifications: true }
  })
  const pageSize = settings.pageSize

  useEffect(() => localStorage.setItem('pilar-devices-v3', JSON.stringify(devices)), [devices])
  useEffect(() => localStorage.setItem('pilar-settings', JSON.stringify(settings)), [settings])
  useEffect(() => { setCurrentPage(1) }, [search, status, partnerFilter, typeFilter, page])
  useEffect(() => {
    if (!toast) return
    const timeout = window.setTimeout(() => setToast(''), 2800)
    return () => window.clearTimeout(timeout)
  }, [toast])

  const filteredDevices = devices.filter((device) => {
    const matchesSearch = Object.values(device).some((value) => String(value).toLowerCase().includes(search.toLowerCase()))
    return matchesSearch
      && (status === 'Semua Status' || device.status === status)
      && (partnerFilter === 'Semua Mitra' || device.partner === partnerFilter)
      && (typeFilter === 'Semua Jenis' || device.type === typeFilter)
  })
  const pageCount = Math.max(1, Math.ceil(filteredDevices.length / pageSize))
  const paginatedDevices = filteredDevices.slice((currentPage - 1) * pageSize, currentPage * pageSize)
  const activeCount = devices.filter((device) => device.status === 'Aktif').length
  const actionCount = devices.filter((device) => device.status === 'Perlu Tindakan').length
  const shippingCount = devices.filter((device) => device.status === 'Dalam Pengiriman').length
  const uniqueSids = [...new Set(devices.map((device) => device.sid))]
  const uniqueContracts = [...new Set(devices.map((device) => device.contract))]
  const uniquePartners = [...new Set(devices.map((device) => device.partner))]
  const uniqueTypes = [...new Set(devices.map((device) => device.type))]
  const uniqueCustomers = [...new Set(devices.map((device) => device.customer))]

  function navigate(nextPage: Page) {
    setPage(nextPage)
    setSearch('')
    setStatus('Semua Status')
    setPartnerFilter('Semua Mitra')
    setTypeFilter('Semua Jenis')
    setSidebarOpen(false)
  }

  function addDevice(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const serialNumber = String(data.get('serialNumber')).trim()
    if (devices.some((device) => device.serialNumber.toLowerCase() === serialNumber.toLowerCase())) {
      setToast('Serial number sudah terdaftar.')
      return
    }
    const newDevice: Device = {
      id: Date.now(), serviceName: String(data.get('serviceName')), contract: String(data.get('contract')),
      customer: String(data.get('customer')), location: String(data.get('location')), city: String(data.get('city')),
      type: String(data.get('type')), brand: String(data.get('brand')), model: String(data.get('model')),
      serialNumber, sid: String(data.get('sid')), partner: String(data.get('partner')),
      installedAt: 'Baru didaftarkan', status: 'Dalam Pengiriman', contractEnd: '31 Des 2028', monthlyCost: 0,
    }
    setDevices((current) => [newDevice, ...current])
    setShowModal(false)
    setToast('Perangkat baru berhasil didaftarkan.')
  }

  function exportCsv() {
    const rows = [['Serial Number', 'Jenis', 'Brand', 'Model', 'SID', 'Kontrak', 'Pelanggan', 'Lokasi', 'Mitra', 'Status'], ...filteredDevices.map((d) => [d.serialNumber, d.type, d.brand, d.model, d.sid, d.contract, d.customer, `${d.location} - ${d.city}`, d.partner, d.status])]
    const csv = rows.map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(',')).join('\n')
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }))
    link.download = 'inventaris-perangkat-mitra.csv'
    link.click()
    URL.revokeObjectURL(link.href)
    setToast('Laporan CSV berhasil dibuat.')
  }

  async function downloadTemplate() {
    const XLSX = await import('xlsx')
    const sample = [{
      'Nama Layanan': 'Managed CPE Enterprise',
      'Nomor Kontrak': 'KTR/MIT/2026/0001',
      Pelanggan: 'PT Contoh Pelanggan',
      'Lokasi Instalasi': 'Kantor Pusat',
      Kota: 'Jakarta Selatan',
      'Jenis Perangkat': 'Router',
      Brand: 'Cisco',
      Model: 'ISR 4331',
      'Serial Number': 'SN-CONTOH-0001',
      SID: 'SID-MIT-000001',
      Mitra: 'PT Contoh Mitra',
      Status: 'Aktif',
      'Tanggal Instalasi': '17 Jul 2026',
      'Tanggal Akhir Kontrak': '31 Des 2028',
      'Biaya Sewa Bulanan': 1500000,
    }]
    const worksheet = XLSX.utils.json_to_sheet(sample)
    worksheet['!cols'] = [24, 22, 24, 22, 18, 18, 14, 20, 22, 20, 24, 20, 20, 24, 22].map((wch) => ({ wch }))
    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Template Inventaris')
    XLSX.writeFile(workbook, 'Template_Bulk_Upload_PILAR.xlsx')
    setToast('Template Excel berhasil diunduh.')
  }

  async function parseExcelFile(file: File) {
    setBulkFileName(file.name)
    try {
      const XLSX = await import('xlsx')
      const workbook = XLSX.read(await file.arrayBuffer(), { type: 'array' })
      const firstSheet = workbook.Sheets[workbook.SheetNames[0]]
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(firstSheet, { defval: '' })
      const existingSerials = new Set(devices.map((device) => device.serialNumber.toLowerCase()))
      const fileSerials = new Set<string>()
      const required = ['Nama Layanan', 'Nomor Kontrak', 'Pelanggan', 'Lokasi Instalasi', 'Kota', 'Jenis Perangkat', 'Brand', 'Model', 'Serial Number', 'SID', 'Mitra']
      const results = rows.map((row, index): BulkResult => {
        const missing = required.filter((key) => !String(row[key] ?? '').trim())
        const serialNumber = String(row['Serial Number'] ?? '').trim()
        if (missing.length) return { row: index + 2, error: `Kolom wajib kosong: ${missing.join(', ')}` }
        if (existingSerials.has(serialNumber.toLowerCase())) return { row: index + 2, error: 'Serial number sudah ada di sistem' }
        if (fileSerials.has(serialNumber.toLowerCase())) return { row: index + 2, error: 'Serial number duplikat di dalam file' }
        fileSerials.add(serialNumber.toLowerCase())
        const rawStatus = String(row.Status || 'Dalam Pengiriman')
        const deviceStatus: DeviceStatus = rawStatus === 'Aktif' || rawStatus === 'Perlu Tindakan' || rawStatus === 'Dalam Pengiriman' ? rawStatus : 'Dalam Pengiriman'
        return {
          row: index + 2,
          device: {
            id: Date.now() + index,
            serviceName: String(row['Nama Layanan']).trim(), contract: String(row['Nomor Kontrak']).trim(),
            customer: String(row.Pelanggan).trim(), location: String(row['Lokasi Instalasi']).trim(), city: String(row.Kota).trim(),
            type: String(row['Jenis Perangkat']).trim(), brand: String(row.Brand).trim(), model: String(row.Model).trim(),
            serialNumber, sid: String(row.SID).trim(), partner: String(row.Mitra).trim(),
            installedAt: String(row['Tanggal Instalasi'] || 'Belum terpasang'), status: deviceStatus,
            contractEnd: String(row['Tanggal Akhir Kontrak'] || 'Belum ditentukan'),
            monthlyCost: Number(row['Biaya Sewa Bulanan']) || 0,
          },
        }
      })
      setBulkResults(results)
    } catch {
      setBulkResults([{ row: 0, error: 'File tidak dapat dibaca. Pastikan format file Excel valid.' }])
    }
  }

  function importBulkData() {
    const validDevices = bulkResults.flatMap((result) => result.device ? [result.device] : [])
    if (!validDevices.length) return
    setDevices((current) => [...validDevices, ...current])
    setShowBulkModal(false)
    setBulkResults([])
    setBulkFileName('')
    setPage('Inventaris Perangkat')
    setToast(`${validDevices.length} perangkat berhasil diimpor.`)
  }

  function updateDeviceStatus(deviceId: number, nextStatus: DeviceStatus) {
    setDevices((current) => current.map((device) => device.id === deviceId
      ? { ...device, status: nextStatus, installedAt: nextStatus === 'Aktif' ? 'Status diperbarui hari ini' : device.installedAt }
      : device))
    setActionDevice(null)
    setToast(nextStatus === 'Aktif' ? 'Perangkat ditandai sudah dikembalikan/selesai.' : `Status perangkat diubah menjadi ${nextStatus}.`)
  }

  function DeviceTable({ compact = false, source }: { compact?: boolean; source?: Device[] }) {
    const sourceRows = source ?? filteredDevices
    const rows = compact ? sourceRows.slice(0, 5) : source ? sourceRows.slice((currentPage - 1) * pageSize, currentPage * pageSize) : paginatedDevices
    return <>
      <div className="table-scroll">
        <table>
          <thead><tr><th>PERANGKAT</th><th>PELANGGAN & LOKASI</th><th>SID / KONTRAK</th><th>MITRA</th><th>STATUS</th><th /></tr></thead>
          <tbody>{rows.map((device) => <tr key={device.id}>
            <td><div className="device-cell"><div className="device-type-icon"><Box size={18} /></div><div><strong>{device.type} · {device.brand}</strong><span>{device.model}</span><code>{device.serialNumber}</code></div></div></td>
            <td><div className="stacked-cell"><strong>{device.customer}</strong><span><MapPin size={13} /> {device.location}, {device.city}</span></div></td>
            <td><div className="stacked-cell"><strong>{device.sid}</strong><span>{device.contract}</span></div></td>
            <td><div className="stacked-cell"><strong>{device.partner}</strong><span>{device.serviceName}</span></div></td>
            <td><div className="status-cell"><span className={`status ${statusClass[device.status]}`}><i />{device.status}</span><small>{device.installedAt}</small></div></td>
            <td><div className="row-action-wrap"><button className="row-action" aria-label={`Tindakan untuk ${device.serialNumber}`} onClick={() => setActionDevice(device)}><MoreHorizontal size={19} /></button></div></td>
          </tr>)}</tbody>
        </table>
        {rows.length === 0 && <div className="empty-state"><Search size={22} /><strong>Data tidak ditemukan</strong><span>Coba kata kunci atau status yang berbeda.</span></div>}
      </div>
      {!compact && <Pagination count={sourceRows.length} />}
    </>
  }

  function Pagination({ count }: { count: number }) {
    return <div className="pagination"><span>Menampilkan {(currentPage - 1) * pageSize + (count ? 1 : 0)}-{Math.min(currentPage * pageSize, count)} dari {count} data</span><div><button disabled={currentPage === 1} onClick={() => setCurrentPage((value) => value - 1)}><ChevronLeft size={15} /></button><b>{currentPage} / {pageCount}</b><button disabled={currentPage === pageCount} onClick={() => setCurrentPage((value) => value + 1)}><ChevronRight size={15} /></button></div></div>
  }

  function DataToolbar() {
    return <div className="table-tools"><div className="inline-search"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari serial number, SID, pelanggan..." /></div><label className="select-wrap partner-select"><select value={partnerFilter} onChange={(event) => setPartnerFilter(event.target.value)}><option>Semua Mitra</option>{uniquePartners.map((partner) => <option key={partner}>{partner}</option>)}</select><ChevronDown size={15} /></label><label className="select-wrap"><select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}><option>Semua Jenis</option>{uniqueTypes.map((type) => <option key={type}>{type}</option>)}</select><ChevronDown size={15} /></label><label className="select-wrap"><select value={status} onChange={(event) => setStatus(event.target.value)}><option>Semua Status</option><option>Aktif</option><option>Perlu Tindakan</option><option>Dalam Pengiriman</option></select><ChevronDown size={15} /></label></div>
  }

  function renderDashboard() {
    return <>
      <section className="metric-grid">
        <Metric icon={Box} tone="blue" title="Total Perangkat" value={devices.length} note={`${activeCount} perangkat aktif`} />
        <Metric icon={Network} tone="purple" title="SID Tercatat" value={uniqueSids.length} note="Terhubung dengan inventaris" />
        <Metric icon={CalendarClock} tone="orange" title="Kontrak Aktif" value={uniqueContracts.length} note="Pantau periode berakhir" />
        <Metric icon={AlertTriangle} tone="red" title="Perlu Tindakan" value={actionCount} note="Belum dikembalikan ke mitra" />
      </section>
      <section className="workspace-grid"><article className="panel device-panel"><div className="panel-header"><div><h2>Perangkat Terbaru</h2><p>Pembaruan inventaris dan status penempatan terakhir.</p></div><button className="secondary-button" onClick={() => navigate('Inventaris Perangkat')}>Lihat Semua <ChevronRight size={16} /></button></div>{DataToolbar()}{DeviceTable({ compact: true })}</article>
        <aside className="side-widgets"><HealthCard /><PartnerCard /></aside></section>
    </>
  }

  function renderPage() {
    if (page === 'Dashboard') return renderDashboard()
    if (page === 'Inventaris Perangkat') return <article className="panel">{DataToolbar()}{DeviceTable({})}</article>
    if (page === 'Layanan & SID') {
      const rows = uniqueSids.filter((sid) => sid.toLowerCase().includes(search.toLowerCase())).map((sid) => {
        const items = devices.filter((d) => d.sid === sid); return { sid, item: items[0], count: items.length }
      })
      const visibleRows = rows.slice((currentPage - 1) * pageSize, currentPage * pageSize)
      return <><div className="concept-banner"><Network size={21} /><div><strong>SID adalah objek layanan, bukan unit perangkat</strong><span>Satu SID dapat menaungi beberapa router, switch, UPS, atau perangkat lain. Klik titik tiga untuk melihat seluruh perangkat pada SID.</span></div></div><EntityTable headers={['SID MITRA', 'NAMA LAYANAN', 'PELANGGAN', 'LOKASI', 'PERANGKAT', 'STATUS']} rows={visibleRows.map(({ sid, item, count }) => [sid, item.serviceName, item.customer, `${item.location}, ${item.city}`, `${count} unit`, item.status])} searchValue={search} setSearchValue={setSearch} footer={Pagination({ count: rows.length })} onRowAction={(rowIndex) => { const selected = visibleRows[rowIndex]; setRelationDetail({ title: selected.sid, subtitle: `${selected.item.serviceName} · ${selected.item.customer}`, devices: devices.filter((device) => device.sid === selected.sid) }) }} /></>
    }
    if (page === 'Kontrak') {
      const rows = uniqueContracts.filter((contract) => contract.toLowerCase().includes(search.toLowerCase())).map((contract) => { const items = devices.filter((d) => d.contract === contract); return { key: contract, items, cells: [contract, items[0].partner, items[0].contractEnd, `${new Set(items.map((d) => d.sid)).size} SID · ${items.length} perangkat`, formatCurrency(items.reduce((sum, d) => sum + d.monthlyCost, 0)), 'Aktif'] } })
      const visibleRows = rows.slice((currentPage - 1) * pageSize, currentPage * pageSize)
      return <EntityTable headers={['NOMOR KONTRAK', 'MITRA', 'BERAKHIR', 'CAKUPAN', 'SEWA / BULAN', 'STATUS']} rows={visibleRows.map((row) => row.cells)} searchValue={search} setSearchValue={setSearch} footer={Pagination({ count: rows.length })} onRowAction={(rowIndex) => { const selected = visibleRows[rowIndex]; setRelationDetail({ title: selected.key, subtitle: `${selected.items[0].partner} · ${new Set(selected.items.map((d) => d.sid)).size} SID`, devices: selected.items }) }} />
    }
    if (page === 'Mitra') {
      const rows = uniquePartners.filter((partner) => partner.toLowerCase().includes(search.toLowerCase())).map((partner) => { const items = devices.filter((d) => d.partner === partner); return { key: partner, items, cells: [partner, `${new Set(items.map((d) => d.contract)).size} kontrak`, `${items.length} perangkat`, `${new Set(items.map((d) => d.sid)).size} SID`, formatCurrency(items.reduce((sum, d) => sum + d.monthlyCost, 0)), 'Aktif'] } })
      return <EntityTable headers={['NAMA MITRA', 'KONTRAK', 'PERANGKAT', 'SID', 'SEWA / BULAN', 'STATUS']} rows={rows.map((row) => row.cells)} searchValue={search} setSearchValue={setSearch} onRowAction={(rowIndex) => { const selected = rows[rowIndex]; setRelationDetail({ title: selected.key, subtitle: `${new Set(selected.items.map((d) => d.contract)).size} kontrak · ${new Set(selected.items.map((d) => d.sid)).size} SID`, devices: selected.items }) }} />
    }
    if (page === 'Pelanggan & Lokasi') {
      const rows = uniqueCustomers.filter((customer) => customer.toLowerCase().includes(search.toLowerCase())).map((customer) => { const items = devices.filter((d) => d.customer === customer); return { key: customer, items, cells: [customer, `${new Set(items.map((d) => `${d.location}-${d.city}`)).size} lokasi`, `${items.length} perangkat`, `${new Set(items.map((d) => d.sid)).size} SID`, items[0].city, 'Terverifikasi'] } })
      return <EntityTable headers={['PELANGGAN', 'LOKASI', 'PERANGKAT', 'SID', 'AREA UTAMA', 'STATUS DATA']} rows={rows.map((row) => row.cells)} searchValue={search} setSearchValue={setSearch} onRowAction={(rowIndex) => { const selected = rows[rowIndex]; setRelationDetail({ title: selected.key, subtitle: `${new Set(selected.items.map((d) => `${d.location}-${d.city}`)).size} lokasi · ${new Set(selected.items.map((d) => d.sid)).size} SID`, devices: selected.items }) }} />
    }
    if (page === 'Pengembalian') {
      const returns = filteredDevices.filter((d) => d.status === 'Perlu Tindakan')
      return <article className="panel"><div className="attention-banner"><AlertTriangle size={20} /><div><strong>{returns.length} perangkat membutuhkan tindak lanjut</strong><span>Gunakan menu tiga titik pada setiap baris untuk melihat detail atau menandai proses pengembalian selesai.</span></div></div>{DataToolbar()}{DeviceTable({ source: returns })}</article>
    }
    if (page === 'Laporan') return <ReportPage />
    if (page === 'Pengaturan') return <SettingsPage />
    const auditRows = devices.slice(0, 80).filter((d) => Object.values(d).some((v) => String(v).toLowerCase().includes(search.toLowerCase()))).map((d, index) => [`17 Jul 2026, ${String(14 - (index % 8)).padStart(2, '0')}:${String(index % 60).padStart(2, '0')}`, index % 3 === 0 ? 'Siti Nurhayati' : 'Andi Rahman', index % 4 === 0 ? 'Perubahan status' : 'Pembaruan inventaris', d.serialNumber, `${d.status} · ${d.sid}`, 'Berhasil'])
    return <EntityTable headers={['WAKTU', 'PENGGUNA', 'AKTIVITAS', 'OBJEK', 'KETERANGAN', 'HASIL']} rows={auditRows.slice((currentPage - 1) * pageSize, currentPage * pageSize)} searchValue={search} setSearchValue={setSearch} footer={Pagination({ count: auditRows.length })} />
  }

  function Metric({ icon: Icon, tone, title, value, note }: { icon: LucideIcon; tone: string; title: string; value: number; note: string }) {
    return <article className="metric-card"><div className={`metric-icon ${tone}`}><Icon size={20} /></div><div className="metric-title"><span>{title}</span><MoreHorizontal size={18} /></div><strong>{value.toLocaleString('id-ID')}</strong><p>{note}</p></article>
  }

  function HealthCard() { return <article className="panel health-card"><div className="panel-header compact"><div><h2>Kesehatan Data</h2><p>Kelengkapan inventaris</p></div><span className="score">96%</span></div><div className="progress"><i style={{ width: '96%' }} /></div><ul><li><span><i className="good" /> Serial number terisi</span><b>100%</b></li><li><span><i className="good" /> Lokasi terverifikasi</span><b>98%</b></li><li><span><i className="warn" /> Dokumen instalasi</span><b>89%</b></li></ul><button className="text-button" onClick={() => navigate('Laporan')}>Lihat detail kualitas data <ChevronRight size={15} /></button></article> }
  function PartnerCard() { const top = uniquePartners.slice(0, 4).map((partner) => ({ partner, count: devices.filter((d) => d.partner === partner).length })); return <article className="panel partner-card"><div className="panel-header compact"><div><h2>Sebaran Mitra</h2><p>{uniquePartners.length} mitra aktif tercatat</p></div></div><div className="partner-bars">{top.map((item) => <div key={item.partner}><span>{item.partner} <b>{item.count}</b></span><i><em style={{ width: `${Math.max(18, item.count / devices.length * 300)}%` }} /></i></div>)}</div><button className="text-button" onClick={() => navigate('Mitra')}>Kelola data mitra <ChevronRight size={15} /></button></article> }
  function ReportPage() { const typeCounts = [...new Set(devices.map((d) => d.type))].map((type) => ({ type, count: devices.filter((d) => d.type === type).length })).sort((a, b) => b.count - a.count); return <div className="report-layout"><section className="metric-grid report-metrics"><Metric icon={Box} tone="blue" title="Total Unit" value={devices.length} note="Seluruh perangkat tercatat" /><Metric icon={PackageCheck} tone="purple" title="Perangkat Aktif" value={activeCount} note={`${shippingCount} dalam pengiriman`} /><Metric icon={Users} tone="orange" title="Jumlah Mitra" value={uniquePartners.length} note={`${uniqueContracts.length} kontrak tercatat`} /><article className="metric-card"><div className="metric-icon red"><Gauge size={20} /></div><div className="metric-title"><span>Total Sewa / Bulan</span></div><strong className="currency-value">{formatCurrency(devices.reduce((sum, d) => sum + d.monthlyCost, 0))}</strong><p>Estimasi berdasarkan data dummy</p></article></section><section className="report-grid"><article className="panel report-card"><div className="panel-header"><div><h2>Komposisi Perangkat</h2><p>Jumlah unit berdasarkan jenis perangkat.</p></div></div><div className="report-bars">{typeCounts.map((item) => <div key={item.type}><span>{item.type}<b>{item.count} unit</b></span><i><em style={{ width: `${item.count / typeCounts[0].count * 100}%` }} /></i></div>)}</div></article><article className="panel report-card"><div className="panel-header"><div><h2>Status Inventaris</h2><p>Distribusi status operasional terkini.</p></div></div><div className="status-summary"><div><span className="summary-dot active" /><b>{activeCount}</b><small>Aktif</small></div><div><span className="summary-dot shipping" /><b>{shippingCount}</b><small>Dalam Pengiriman</small></div><div><span className="summary-dot action" /><b>{actionCount}</b><small>Perlu Tindakan</small></div></div></article></section></div> }
  function SettingsPage() { return <form className="settings-layout" onSubmit={(event) => { event.preventDefault(); setToast('Pengaturan PILAR berhasil disimpan.') }}><section className="panel settings-card"><div className="panel-header"><div><h2>Identitas Organisasi</h2><p>Informasi yang digunakan pada tampilan dan laporan.</p></div></div><div className="settings-fields"><label>Nama unit / organisasi<input value={settings.organizationName} onChange={(event) => setSettings((current) => ({ ...current, organizationName: event.target.value }))} /></label><label>Pengingat kontrak berakhir<select value={settings.reminderDays} onChange={(event) => setSettings((current) => ({ ...current, reminderDays: Number(event.target.value) }))}><option value={30}>30 hari sebelumnya</option><option value={60}>60 hari sebelumnya</option><option value={90}>90 hari sebelumnya</option></select></label><label>Jumlah baris per halaman<select value={settings.pageSize} onChange={(event) => setSettings((current) => ({ ...current, pageSize: Number(event.target.value) }))}><option value={12}>12 baris</option><option value={25}>25 baris</option><option value={50}>50 baris</option></select></label><label className="toggle-setting"><span><strong>Notifikasi email</strong><small>Kirim pengingat kontrak dan pengembalian perangkat.</small></span><input type="checkbox" checked={settings.emailNotifications} onChange={(event) => setSettings((current) => ({ ...current, emailNotifications: event.target.checked }))} /></label></div><div className="settings-actions"><button className="primary-button" type="submit">Simpan Pengaturan</button></div></section><aside className="panel settings-note"><Settings size={25} /><h2>Preferensi tersimpan</h2><p>Pengaturan disimpan pada browser untuk versi MVP ini. Pada implementasi produksi, preferensi akan disimpan per pengguna atau organisasi di database.</p></aside></form> }

  return <div className="app-shell">
    {sidebarOpen && <button className="sidebar-overlay" aria-label="Tutup menu" onClick={() => setSidebarOpen(false)} />}
    <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}><div className="brand"><div className="brand-mark">P</div><div><strong>PILAR</strong><span>Platform Inventory Layanan dan Aset Mitra</span></div></div><nav>{navGroups.map((group) => <div className="nav-group" key={group.title}><p>{group.title}</p>{group.items.map((item) => <button className={`nav-item ${page === item.label ? 'active' : ''}`} key={item.label} onClick={() => navigate(item.label)}><item.icon size={19} /><span>{item.label}</span>{item.label === 'Pengembalian' && <b>{actionCount}</b>}</button>)}</div>)}</nav><div className="sidebar-footer"><button className="nav-item"><CircleHelp size={19} /><span>Pusat Bantuan</span></button><button className={`nav-item ${page === 'Pengaturan' ? 'active' : ''}`} onClick={() => navigate('Pengaturan')}><Settings size={19} /><span>Pengaturan</span></button><div className="user-menu-wrap"><button className="user-card" onClick={() => setShowUserMenu((current) => !current)}><div className="avatar">AR</div><div><strong>Andi Rahman</strong><span>Service Delivery</span></div><MoreHorizontal size={18} /></button>{showUserMenu && <div className="user-menu"><button onClick={() => { setShowUserMenu(false); setToast('Profil Andi Rahman dibuka.') }}><Eye size={16} /> Lihat profil</button><button onClick={() => { setShowUserMenu(false); navigate('Pengaturan') }}><Settings size={16} /> Preferensi akun</button><button onClick={() => { setShowUserMenu(false); setToast('Fitur ganti akun disimulasikan pada MVP.') }}><Users size={16} /> Ganti akun</button></div>}</div></div></aside>
    <main><header className="topbar"><button className="icon-button menu-button" onClick={() => setSidebarOpen(true)} aria-label="Buka menu"><Menu size={20} /></button><div className="global-search"><Search size={19} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={`Cari di ${page.toLowerCase()}...`} /><kbd>⌘ K</kbd></div><button className="icon-button notification"><Bell size={20} /><i /></button><button className="help-link"><CircleHelp size={19} /> Bantuan</button></header><div className="content"><section className="page-heading"><div><p className="eyebrow">{page === 'Dashboard' ? 'RINGKASAN OPERASIONAL' : 'MODUL DATA'}</p><h1>{page === 'Dashboard' ? 'Selamat siang, Andi.' : page}</h1><p>{pageDescriptions[page]}</p></div><div className="heading-actions">{page !== 'Dashboard' && <button className="secondary-button" onClick={exportCsv}><Download size={18} /> Ekspor CSV</button>}<button className="secondary-button upload-button" onClick={() => setShowBulkModal(true)}><FileSpreadsheet size={18} /> Upload Excel</button><button className="primary-button" onClick={() => setShowModal(true)}><Plus size={18} /> Daftarkan Perangkat</button></div></section>{renderPage()}</div></main>
    {showModal && <div className="modal-backdrop" role="presentation" onMouseDown={() => setShowModal(false)}><section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" onMouseDown={(event) => event.stopPropagation()}><div className="modal-header"><div><p className="eyebrow">INVENTARIS BARU</p><h2 id="modal-title">Daftarkan Perangkat Mitra</h2><span>Hubungkan unit fisik dengan SID, kontrak, dan lokasi pelanggan.</span></div><button className="icon-button" onClick={() => setShowModal(false)}><X size={20} /></button></div><form onSubmit={addDevice}><div className="form-grid"><label>Nama layanan mitra<input name="serviceName" required /></label><label>Nomor kontrak<input name="contract" required /></label><label>SID mitra<input name="sid" required /></label><label>Nama mitra<input name="partner" required /></label><label>Nama pelanggan<input name="customer" required /></label><label>Lokasi instalasi<input name="location" required /></label><label>Kota<input name="city" required /></label><label>Jenis perangkat<select name="type"><option>Router</option><option>Switch</option><option>UPS</option><option>Radio IP</option><option>Firewall</option><option>Modem</option></select></label><label>Brand<input name="brand" required /></label><label>Model / tipe<input name="model" required /></label><label className="full-width">Serial number<input name="serialNumber" required /></label></div><div className="form-note"><ShieldCheck size={17} /><span>Sistem akan menolak serial number yang sudah terdaftar.</span></div><div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setShowModal(false)}>Batal</button><button type="submit" className="primary-button"><Plus size={17} /> Simpan Perangkat</button></div></form></section></div>}
    {showBulkModal && <div className="modal-backdrop" role="presentation" onMouseDown={() => setShowBulkModal(false)}><section className="modal bulk-modal" role="dialog" aria-modal="true" aria-labelledby="bulk-title" onMouseDown={(event) => event.stopPropagation()}><div className="modal-header"><div><p className="eyebrow">IMPOR DATA MASSAL</p><h2 id="bulk-title">Upload Inventaris dari Excel</h2><span>Gunakan template PILAR agar seluruh kolom dapat dikenali dan divalidasi.</span></div><button className="icon-button" onClick={() => setShowBulkModal(false)}><X size={21} /></button></div><div className="bulk-content"><div className="bulk-step"><span>1</span><div><strong>Unduh dan isi template</strong><p>Jangan mengubah nama kolom pada baris pertama.</p></div><button className="secondary-button" onClick={downloadTemplate}><Download size={17} /> Unduh Template</button></div><label className="upload-zone"><input type="file" accept=".xlsx,.xls" onChange={(event) => { const file = event.target.files?.[0]; if (file) void parseExcelFile(file) }} /><UploadCloud size={34} /><strong>{bulkFileName || 'Pilih atau jatuhkan file Excel'}</strong><span>Format yang didukung: .xlsx dan .xls</span></label>{bulkResults.length > 0 && <div className="bulk-validation"><div className="validation-summary"><div><b>{bulkResults.filter((item) => item.device).length}</b><span>Data valid</span></div><div className="invalid"><b>{bulkResults.filter((item) => item.error).length}</b><span>Perlu diperbaiki</span></div><div><b>{bulkResults.length}</b><span>Total baris</span></div></div><div className="preview-table"><table><thead><tr><th>BARIS</th><th>SERIAL NUMBER</th><th>PERANGKAT / MITRA</th><th>HASIL VALIDASI</th></tr></thead><tbody>{bulkResults.slice(0, 8).map((result) => <tr key={result.row}><td>{result.row || '-'}</td><td>{result.device?.serialNumber || '-'}</td><td>{result.device ? `${result.device.type} · ${result.device.partner}` : '-'}</td><td><span className={`validation-badge ${result.error ? 'invalid' : 'valid'}`}>{result.error || 'Siap diimpor'}</span></td></tr>)}</tbody></table></div>{bulkResults.length > 8 && <p className="preview-note">Menampilkan 8 dari {bulkResults.length} baris.</p>}</div>}</div><div className="modal-actions bulk-actions"><button type="button" className="secondary-button" onClick={() => setShowBulkModal(false)}>Batal</button><button type="button" className="primary-button" disabled={!bulkResults.some((item) => item.device)} onClick={importBulkData}><UploadCloud size={18} /> Impor {bulkResults.filter((item) => item.device).length || ''} Data Valid</button></div></section></div>}
    {actionDevice && <div className="action-sheet-backdrop" onMouseDown={() => setActionDevice(null)}><div className="action-sheet" onMouseDown={(event) => event.stopPropagation()}><div className="action-sheet-head"><div><strong>{actionDevice.type} · {actionDevice.brand}</strong><span>{actionDevice.serialNumber}</span></div><button className="icon-button" onClick={() => setActionDevice(null)}><X size={19} /></button></div><button onClick={() => { setDetailDevice(actionDevice); setActionDevice(null) }}><Eye size={18} /> Lihat detail perangkat</button><button onClick={() => { const selected = actionDevice; setActionDevice(null); setRelationDetail({ title: selected.sid, subtitle: `${selected.serviceName} · seluruh perangkat pada SID`, devices: devices.filter((device) => device.sid === selected.sid) }) }}><Network size={18} /> Lihat perangkat satu SID</button>{actionDevice.status === 'Perlu Tindakan' ? <button onClick={() => updateDeviceStatus(actionDevice.id, 'Aktif')}><PackageCheck size={18} /> Tandai pengembalian selesai</button> : <button onClick={() => updateDeviceStatus(actionDevice.id, 'Perlu Tindakan')}><RotateCcw size={18} /> Proses pengembalian</button>}<button onClick={() => updateDeviceStatus(actionDevice.id, 'Dalam Pengiriman')}><UploadCloud size={18} /> Tandai dalam pengiriman</button></div></div>}
    {detailDevice && <div className="modal-backdrop" role="presentation" onMouseDown={() => setDetailDevice(null)}><section className="modal detail-modal" role="dialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()}><div className="modal-header"><div><p className="eyebrow">DETAIL PERANGKAT</p><h2>{detailDevice.type} · {detailDevice.brand}</h2><span>{detailDevice.serialNumber}</span></div><button className="icon-button" onClick={() => setDetailDevice(null)}><X size={21} /></button></div><div className="detail-grid"><div><span>Model</span><strong>{detailDevice.model}</strong></div><div><span>Status</span><strong>{detailDevice.status}</strong></div><div><span>SID</span><strong>{detailDevice.sid}</strong></div><div><span>Kontrak</span><strong>{detailDevice.contract}</strong></div><div><span>Mitra</span><strong>{detailDevice.partner}</strong></div><div><span>Layanan</span><strong>{detailDevice.serviceName}</strong></div><div><span>Pelanggan</span><strong>{detailDevice.customer}</strong></div><div><span>Lokasi</span><strong>{detailDevice.location}, {detailDevice.city}</strong></div></div><div className="modal-actions"><button className="secondary-button" onClick={() => setDetailDevice(null)}>Tutup</button></div></section></div>}
    {relationDetail && <div className="modal-backdrop" role="presentation" onMouseDown={() => setRelationDetail(null)}><section className="modal relation-modal" role="dialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()}><div className="modal-header"><div><p className="eyebrow">DETAIL RELASI</p><h2>{relationDetail.title}</h2><span>{relationDetail.subtitle}</span></div><button className="icon-button" onClick={() => setRelationDetail(null)}><X size={21} /></button></div><div className="relation-summary"><div><b>{relationDetail.devices.length}</b><span>Perangkat</span></div><div><b>{new Set(relationDetail.devices.map((device) => device.sid)).size}</b><span>SID</span></div><div><b>{new Set(relationDetail.devices.map((device) => device.contract)).size}</b><span>Kontrak</span></div><div><b>{new Set(relationDetail.devices.map((device) => `${device.location}-${device.city}`)).size}</b><span>Lokasi</span></div></div><div className="relation-list">{relationDetail.devices.map((device) => <button key={device.id} onClick={() => { setRelationDetail(null); setDetailDevice(device) }}><div className="device-type-icon"><Box size={18} /></div><div><strong>{device.type} · {device.brand} {device.model}</strong><span>{device.serialNumber} · {device.sid}</span><small>{device.location}, {device.city}</small></div><span className={`status ${statusClass[device.status]}`}><i />{device.status}</span><ChevronRight size={18} /></button>)}</div><div className="modal-actions"><button className="secondary-button" onClick={() => setRelationDetail(null)}>Tutup</button></div></section></div>}
    {toast && <div className="toast">{toast}</div>}
  </div>
}

function EntityTable({ headers, rows, searchValue, setSearchValue, footer, onRowAction }: { headers: string[]; rows: string[][]; searchValue: string; setSearchValue: (value: string) => void; footer?: ReactNode; onRowAction?: (rowIndex: number) => void }) {
  return <article className="panel"><div className="table-tools"><div className="inline-search"><Search size={16} /><input value={searchValue} onChange={(event) => setSearchValue(event.target.value)} placeholder="Cari data pada halaman ini..." /></div></div><div className="table-scroll"><table className="entity-table"><thead><tr>{headers.map((header) => <th key={header}>{header}</th>)}{onRowAction && <th />}</tr></thead><tbody>{rows.map((row, rowIndex) => <tr key={`${row[0]}-${rowIndex}`}>{row.map((cell, cellIndex) => <td key={`${cell}-${cellIndex}`}><span className={cellIndex === 0 ? 'primary-cell' : ''}>{cell}</span></td>)}{onRowAction && <td><button className="row-action" aria-label={`Lihat detail ${row[0]}`} onClick={() => onRowAction(rowIndex)}><MoreHorizontal size={19} /></button></td>}</tr>)}</tbody></table>{rows.length === 0 && <div className="empty-state"><Search size={22} /><strong>Data tidak ditemukan</strong></div>}</div>{footer}</article>
}

export default App
