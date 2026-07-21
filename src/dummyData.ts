export type DeviceStatus = 'Aktif' | 'Perlu Tindakan' | 'Dalam Pengiriman'

export type Device = {
  id: number
  serviceName: string
  contract: string
  customer: string
  location: string
  city: string
  type: string
  brand: string
  model: string
  serialNumber: string
  sid: string
  partner: string
  installedAt: string
  status: DeviceStatus
  contractEnd: string
  monthlyCost: number
}

const partners = [
  'PT Mitra Infrastruktur',
  'Lintas Network Technology',
  'PT Solusi Integrasi Nusantara',
  'Telco Equipment Link',
  'PT Akses Digital Mandiri',
  'PT Prima Sarana Telekomunikasi',
  'Nusantara Network Solutions',
  'PT Daya Koneksi Indonesia',
]

const customers = [
  'PT Nusantara Logistik', 'PT Garuda Pangan Indonesia', 'Bank Sentosa Raya',
  'PT Bumi Mineral Sejahtera', 'PT Karya Retail Nasional', 'PT Agro Lestari Abadi',
  'RS Medika Utama', 'Universitas Cakrawala', 'PT Samudra Ekspres',
  'PT Industri Baja Persada', 'Koperasi Finansial Nasional', 'PT Energi Hijau Indonesia',
  'PT Pangan Sejahtera', 'Asuransi Amanah Indonesia', 'PT Tekstil Maju Bersama',
]

const sites = [
  ['Kantor Pusat Sudirman', 'Jakarta Selatan'], ['Pabrik Cikarang', 'Kabupaten Bekasi'],
  ['KCP Diponegoro', 'Surabaya'], ['Hub Makassar', 'Makassar'],
  ['Site Tambang Utara', 'Balikpapan'], ['Gudang KIM', 'Medan'],
  ['Kantor Regional', 'Bandung'], ['Data Center Barat', 'Tangerang'],
  ['Cabang Pemuda', 'Semarang'], ['Pabrik Karawang', 'Karawang'],
  ['Site Pelabuhan', 'Batam'], ['Kantor Area', 'Palembang'],
]

const deviceCatalog = [
  ['Router', 'Cisco', 'ISR 4331'], ['Router', 'Huawei', 'AR6140-16G4XG'],
  ['Router', 'MikroTik', 'CCR2004-16G-2S+'], ['Switch', 'Cisco', 'Catalyst 9200L'],
  ['Switch', 'Huawei', 'S5735-L24T4S-A'], ['UPS', 'APC', 'Smart-UPS SRT 3kVA'],
  ['Radio IP', 'Ceragon', 'IP-20C'], ['Firewall', 'Fortinet', 'FortiGate 100F'],
  ['Modem', 'Nokia', '7750 SR'], ['Access Point', 'Aruba', 'AP-515'],
]

const services = [
  'Managed CPE Enterprise', 'Sewa Perangkat WAN', 'Managed Network Device',
  'Power Backup Service', 'Radio Backhaul Rental', 'Secure Edge Equipment',
]

const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']

export function generateDummyDevices(count = 300): Device[] {
  return Array.from({ length: count }, (_, index) => {
    const id = index + 1
    const sidGroup = Math.floor(index / 3)
    const contractGroup = Math.floor(sidGroup / 4)
    const partnerIndex = contractGroup % partners.length
    const customerIndex = (sidGroup * 5 + partnerIndex) % customers.length
    const site = sites[(sidGroup * 3 + customerIndex) % sites.length]
    const catalog = deviceCatalog[(index + sidGroup * 2) % deviceCatalog.length]
    const year = 2023 + (contractGroup % 4)
    const month = sidGroup % 12
    const day = (sidGroup % 27) + 1
    const status: DeviceStatus = index % 17 === 0
      ? 'Perlu Tindakan'
      : index % 11 === 0
        ? 'Dalam Pengiriman'
        : 'Aktif'

    return {
      id,
      serviceName: services[sidGroup % services.length],
      contract: `KTR/${String(partners[partnerIndex]).replace(/[^A-Z]/g, '').slice(0, 3)}/${year}/${String(contractGroup + 1).padStart(4, '0')}`,
      customer: customers[customerIndex],
      location: site[0],
      city: site[1],
      type: catalog[0],
      brand: catalog[1],
      model: catalog[2],
      serialNumber: `${catalog[1].slice(0, 3).toUpperCase()}${year}${String(id).padStart(7, '0')}`,
      sid: `SID-${String(partnerIndex + 1).padStart(2, '0')}-${String(sidGroup + 10001).padStart(6, '0')}`,
      partner: partners[partnerIndex],
      installedAt: status === 'Dalam Pengiriman' ? 'Belum terpasang' : `${String(day).padStart(2, '0')} ${monthNames[month]} ${year}`,
      status,
      contractEnd: `${String(day).padStart(2, '0')} ${monthNames[(month + 5) % 12]} ${year + 2}`,
      monthlyCost: 450000 + ((index * 137000) % 4750000),
    }
  })
}
