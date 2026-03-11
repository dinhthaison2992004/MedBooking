import React, { useEffect, useState } from 'react'
import { adminService } from '../services/adminApi'
import { DollarSign, User, Phone, FileText, CreditCard, QrCode, CheckCircle, AlertCircle } from 'lucide-react'
import toast from 'react-hot-toast'

const StaffOrders = () => {
  const [encounters, setEncounters] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showInvoiceModal, setShowInvoiceModal] = useState(false)
  const [showPaymentModal, setShowPaymentModal] = useState(false)
  const [selectedEncounter, setSelectedEncounter] = useState(null)
  const [invoice, setInvoice] = useState(null)
  const [paymentMethod, setPaymentMethod] = useState('cash')
  const [creating, setCreating] = useState(false)
  const [paying, setPaying] = useState(false)
  const [qrData, setQrData] = useState(null)
  const [generatingQR, setGeneratingQR] = useState(false)
  const [autoCheckingPayment, setAutoCheckingPayment] = useState(false)

  const load = async () => {
    try {
      setLoading(true)
      const data = await adminService.getWaitingPaymentEncounters()
      setEncounters(data || [])
    } catch (e) {
      setError(e?.response?.data?.message || 'Không tải được danh sách đơn')
      toast.error(e?.response?.data?.message || 'Không tải được danh sách đơn')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const openCreateInvoice = async (encounter) => {
    setSelectedEncounter(encounter)
    setInvoice(null)
    setShowInvoiceModal(true)
  }

  const createInvoice = async () => {
    if (!selectedEncounter) return
    try {
      setCreating(true)
      const created = await adminService.createInvoice({ encounter_id: selectedEncounter.id })
      setInvoice(created)
      await load()
      setShowInvoiceModal(false)
      setShowPaymentModal(true)
      toast.success('Tạo hóa đơn thành công!')
    } catch (e) {
      toast.error(e?.response?.data?.message || 'Không thể tạo hóa đơn')
    } finally {
      setCreating(false)
    }
  }

  const openPayment = async (encounter) => {
    setSelectedEncounter(encounter)
    if (encounter.Invoices && encounter.Invoices.length > 0) {
      try {
        const inv = await adminService.getInvoice(encounter.Invoices[0].id)
        setInvoice(inv)
        if (inv.qr_data) {
          setQrData(inv.qr_data)
        }
      } catch {
        setInvoice(null)
      }
    } else {
      setInvoice(null)
    }
    setPaymentMethod('cash')
    setQrData(null)
    setShowPaymentModal(true)
  }

  const generateQR = async () => {
    if (!invoice) return
    try {
      setGeneratingQR(true)
      const response = await adminService.generateQRCode(invoice.id)
      if (response.qr_data) {
        setQrData(response.qr_data)
      }
      if (response.invoice) {
        setInvoice(response.invoice)
      } else {
        const updatedInvoice = await adminService.getInvoice(invoice.id)
        setInvoice(updatedInvoice)
      }
      toast.success('Tạo QR code thành công!')
    } catch (e) {
      toast.error(e?.response?.data?.message || 'Không thể tạo QR code')
    } finally {
      setGeneratingQR(false)
    }
  }

  const refreshInvoiceStatus = async ({ silent = false, auto = false } = {}) => {
    if (!invoice) return
    try {
      if (auto) {
        setAutoCheckingPayment(true)
      }
      const updatedInvoice = await adminService.getInvoice(invoice.id)
      setInvoice(updatedInvoice)
      if (updatedInvoice.status === 'paid') {
        toast.success('Thanh toán thành công!')
        setQrData(updatedInvoice.qr_data || qrData)
        setAutoCheckingPayment(false)
        setCheckingPayment(false)
        return true
      }
    } catch (e) {
      if (!silent) toast.error('Không thể kiểm tra trạng thái thanh toán')
    } finally {
      setAutoCheckingPayment(false)
    }
    return false
  }

  useEffect(() => {
    if (!showPaymentModal || paymentMethod !== 'sepay' || !invoice || invoice.status === 'paid') return
    if (!invoice.qr_generated && !qrData) return

    const interval = setInterval(() => {
      refreshInvoiceStatus({ silent: true, auto: true })
    }, 5000)

    refreshInvoiceStatus({ silent: true, auto: true })

    return () => clearInterval(interval)
  }, [showPaymentModal, paymentMethod, invoice, qrData])

  const processPayment = async () => {
    if (!invoice) {
      toast.error('Chưa có hóa đơn. Vui lòng tạo hóa đơn trước.')
      return
    }
    
    if (invoice.locked && paymentMethod !== 'sepay') {
      toast.error('Hóa đơn đã tạo QR code. Vui lòng chọn "Chuyển khoản QR (Sepay)" để thanh toán.')
      return
    }
    
    if (paymentMethod === 'sepay' && !invoice.qr_generated && !qrData) {
      toast.error('Vui lòng tạo QR code trước khi thanh toán')
      return
    }

    if (paymentMethod === 'cash') {
      if (invoice.locked) {
        toast.error('Hóa đơn đã tạo QR code. Không thể thanh toán tiền mặt. Vui lòng dùng QR code.')
        return
      }
      
      try {
        setPaying(true)
        await adminService.createPayment({
          invoice_id: invoice.id,
          method: 'cash',
          amount: invoice.total_amount
        })
        setShowPaymentModal(false)
        setInvoice(null)
        setQrData(null)
        setSelectedEncounter(null)
        await load()
        toast.success('Thanh toán thành công!')
      } catch (e) {
        toast.error(e?.response?.data?.message || 'Thanh toán thất bại')
      } finally {
        setPaying(false)
      }
    }
  }

  const calculateEstimatedTotal = (encounter) => {
    let total = 0
    if (encounter.LabOrders) {
      encounter.LabOrders.forEach(lo => {
        const price = lo.labPackagePrice || 0
        total += price
      })
    }
    if (encounter.Prescriptions) {
      encounter.Prescriptions.forEach(presc => {
        if (presc.PrescriptionItems) {
          presc.PrescriptionItems.forEach(item => {
            const amount = (Number(item.quantity) || 0) * (Number(item.unit_price) || 0)
            total += amount
          })
        }
      })
    }
    return total
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-yellow-50 via-white to-orange-50 p-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-4xl font-bold bg-gradient-to-r from-yellow-600 to-orange-600 bg-clip-text text-transparent mb-2">
          Đơn cần thanh toán
        </h1>
        <p className="text-gray-600 text-lg">Quản lý và xử lý thanh toán cho các đơn hàng</p>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl shadow-xl p-12 text-center border border-gray-100">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-yellow-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Đang tải...</p>
        </div>
      ) : error ? (
        <div className="bg-white rounded-2xl shadow-xl p-8 border border-red-200">
          <div className="flex items-center gap-3 text-red-600">
            <AlertCircle className="w-6 h-6" />
            <p className="text-lg font-semibold">{error}</p>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
          <div className="bg-gradient-to-r from-yellow-600 to-orange-600 px-6 py-4">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <DollarSign className="w-6 h-6" />
              Danh sách đơn hàng
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Thời gian kết thúc</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Bệnh nhân</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Số điện thoại</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Hóa đơn</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Tổng tiền</th>
                  <th className="px-6 py-4 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">Hành động</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200 text-sm">
                {encounters.map(e => {
                  const hasInvoice = e.Invoices && e.Invoices.length > 0
                  const invoiceStatus = hasInvoice ? e.Invoices[0].status : null
                  const estimatedTotal = calculateEstimatedTotal(e)
                  return (
                    <tr key={e.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">{e.ended_at ? new Date(e.ended_at).toLocaleString('vi-VN') : '-'}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <User className="w-4 h-4 text-gray-400" />
                          <span className="font-semibold">{e.Patient?.Profile?.full_name || '-'}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <Phone className="w-4 h-4 text-gray-400" />
                          <span>{e.Patient?.Profile?.phone || '-'}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {hasInvoice ? (
                          <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                            invoiceStatus === 'paid' ? 'bg-gradient-to-r from-green-500 to-green-600 text-white' :
                            invoiceStatus === 'partially_paid' ? 'bg-gradient-to-r from-yellow-500 to-yellow-600 text-white' :
                            'bg-gradient-to-r from-red-500 to-red-600 text-white'
                          }`}>
                            {invoiceStatus === 'paid' ? 'Đã thanh toán' : invoiceStatus === 'partially_paid' ? 'Thanh toán một phần' : 'Chưa thanh toán'}
                          </span>
                        ) : (
                          <span className="text-gray-500 font-medium">Chưa có</span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {hasInvoice ? (
                          <span className="font-bold text-lg text-gray-900">{Number(e.Invoices[0].total_amount || 0).toLocaleString('vi-VN')}₫</span>
                        ) : (
                          <span className="text-gray-500">{estimatedTotal.toLocaleString('vi-VN')}₫ <span className="text-xs">(ước tính)</span></span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right space-x-2">
                        {!hasInvoice && (
                          <button onClick={() => openCreateInvoice(e)} className="px-4 py-2 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-lg hover:from-blue-600 hover:to-blue-700 transition-all shadow-md hover:shadow-lg font-semibold">
                            Tạo hóa đơn
                          </button>
                        )}
                        {hasInvoice && invoiceStatus !== 'paid' && (
                          <button onClick={() => openPayment(e)} className="px-4 py-2 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white rounded-lg hover:from-emerald-600 hover:to-emerald-700 transition-all shadow-md hover:shadow-lg font-semibold">
                            Thanh toán
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })}
                {!encounters.length && (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center">
                      <DollarSign className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                      <p className="text-gray-500 text-lg">Không có đơn cần thanh toán</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create Invoice Modal */}
      {showInvoiceModal && selectedEncounter && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-auto border border-gray-200">
            <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-4 rounded-t-2xl">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-bold text-white flex items-center gap-2">
                  <FileText className="w-6 h-6" />
                  Tạo hóa đơn
                </h3>
                <button onClick={() => { setShowInvoiceModal(false); setSelectedEncounter(null); setInvoice(null) }} className="px-4 py-2 bg-white/20 backdrop-blur-sm text-white rounded-lg hover:bg-white/30 transition-all font-semibold">
                  Đóng
                </button>
              </div>
            </div>
            <div className="p-6">
              <div className="mb-6 space-y-3">
                <div className="flex items-center gap-2 text-gray-700">
                  <User className="w-5 h-5 text-blue-600" />
                  <strong>Bệnh nhân:</strong> {selectedEncounter.Patient?.Profile?.full_name || '-'}
                </div>
                <div className="flex items-center gap-2 text-gray-700">
                  <FileText className="w-5 h-5 text-blue-600" />
                  <strong>Thời gian kết thúc:</strong> {selectedEncounter.ended_at ? new Date(selectedEncounter.ended_at).toLocaleString('vi-VN') : '-'}
                </div>
              </div>
              <div className="border-2 border-gray-200 rounded-xl p-6 bg-gradient-to-br from-gray-50 to-white">
                <div className="font-bold text-lg mb-4 text-gray-800">Chi tiết hóa đơn (ước tính):</div>
                <div className="space-y-3">
                  {selectedEncounter.LabOrders?.map(lo => {
                    const price = lo.labPackagePrice || 0
                    const packageName = lo.labPackageName || lo.test_name
                    return (
                      <div key={lo.id} className="flex justify-between items-center p-3 bg-white rounded-lg border border-gray-200">
                        <span className="text-gray-700">Gói xét nghiệm: {packageName} (Mã: {lo.test_code || 'N/A'})</span>
                        <span className="font-bold text-gray-900">{price > 0 ? `${price.toLocaleString('vi-VN')}₫` : 'Miễn phí'}</span>
                      </div>
                    )
                  })}
                  {(!selectedEncounter.LabOrders || selectedEncounter.LabOrders.length === 0) && (
                    <div className="text-gray-500 text-sm p-3">Không có gói xét nghiệm</div>
                  )}
                  {selectedEncounter.Prescriptions?.map(presc => {
                    return presc.PrescriptionItems?.map(item => {
                      const amount = (Number(item.quantity) || 0) * (Number(item.unit_price) || 0)
                      return (
                        <div key={item.id} className="flex justify-between items-center p-3 bg-white rounded-lg border border-gray-200">
                          <span className="text-gray-700">Thuốc: {item.Medication?.name || 'Thuốc'} (SL: {item.quantity})</span>
                          <span className="font-bold text-gray-900">{amount.toLocaleString('vi-VN')}₫</span>
                        </div>
                      )
                    })
                  })}
                  <div className="border-t-2 border-gray-300 pt-4 mt-4 flex justify-between items-center">
                    <span className="font-bold text-lg text-gray-800">Tổng cộng:</span>
                    <span className="font-bold text-2xl text-blue-600">{calculateEstimatedTotal(selectedEncounter).toLocaleString('vi-VN')}₫</span>
                  </div>
                </div>
              </div>
              {invoice && (
                <div className="mt-4 p-4 bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-200 rounded-xl">
                  <div className="text-green-700 font-bold flex items-center gap-2">
                    <CheckCircle className="w-5 h-5" />
                    Hóa đơn đã được tạo thành công!
                  </div>
                  <div className="text-sm text-green-600 mt-1">Mã hóa đơn: #{invoice.id}</div>
                </div>
              )}
              <div className="flex justify-end gap-3 mt-6">
                <button onClick={() => { setShowInvoiceModal(false); setSelectedEncounter(null); setInvoice(null) }} className="px-6 py-3 border-2 border-gray-300 rounded-xl hover:bg-gray-50 transition-all font-semibold">
                  Hủy
                </button>
                {!invoice && (
                  <button disabled={creating} onClick={createInvoice} className={`px-6 py-3 rounded-xl text-white font-semibold transition-all shadow-lg hover:shadow-xl ${creating ? 'bg-blue-300' : 'bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700'}`}>
                    {creating ? 'Đang tạo...' : 'Xác nhận tạo hóa đơn'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Payment Modal */}
      {showPaymentModal && invoice && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-auto border border-gray-200">
            <div className="bg-gradient-to-r from-emerald-600 to-green-600 px-6 py-4 rounded-t-2xl">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-bold text-white flex items-center gap-2">
                  <CreditCard className="w-6 h-6" />
                  Thanh toán
                </h3>
                <button onClick={() => { setShowPaymentModal(false); setSelectedEncounter(null); setInvoice(null); setQrData(null) }} className="px-4 py-2 bg-white/20 backdrop-blur-sm text-white rounded-lg hover:bg-white/30 transition-all font-semibold">
                  Đóng
                </button>
              </div>
            </div>
            <div className="p-6">
              <div className="mb-6 space-y-3">
                <div className="flex items-center gap-2 text-gray-700">
                  <User className="w-5 h-5 text-emerald-600" />
                  <strong>Bệnh nhân:</strong> {selectedEncounter?.Patient?.Profile?.full_name || '-'}
                </div>
                <div className="flex items-center gap-2 text-gray-700">
                  <FileText className="w-5 h-5 text-emerald-600" />
                  <strong>Mã hóa đơn:</strong> #{invoice.id}
                </div>
              </div>
              <div className="border-2 border-gray-200 rounded-xl p-6 bg-gradient-to-br from-gray-50 to-white mb-6">
                <div className="font-bold text-lg mb-4 text-gray-800">Chi tiết hóa đơn:</div>
                <div className="space-y-3">
                  {invoice.InvoiceItems?.map(item => (
                    <div key={item.id} className="flex justify-between items-center p-3 bg-white rounded-lg border border-gray-200">
                      <span className="text-gray-700">{item.description}</span>
                      <span className="font-bold text-gray-900">{Number(item.quantity || 0).toLocaleString('vi-VN')} x {Number(item.unit_price || 0).toLocaleString('vi-VN')}₫</span>
                    </div>
                  ))}
                  <div className="border-t-2 border-gray-300 pt-4 mt-4 flex justify-between items-center">
                    <span className="font-bold text-lg text-gray-800">Tổng cộng:</span>
                    <span className="font-bold text-2xl text-emerald-600">{Number(invoice.total_amount || 0).toLocaleString('vi-VN')}₫</span>
                  </div>
                </div>
              </div>
              <div className="mb-6">
                <label className="block text-sm font-semibold text-gray-700 mb-3">Phương thức thanh toán:</label>
                <select 
                  value={paymentMethod} 
                  onChange={e => {
                    setPaymentMethod(e.target.value)
                    if (e.target.value !== 'sepay') {
                      setQrData(null)
                    }
                  }} 
                  className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 bg-white cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all"
                  disabled={invoice?.status === 'paid'}
                >
                  <option value="cash">Tiền mặt</option>
                  <option value="sepay">Chuyển khoản QR (Sepay)</option>
                </select>
                {invoice?.locked && invoice?.status !== 'paid' && paymentMethod !== 'sepay' && (
                  <p className="text-xs text-yellow-600 mt-2 flex items-center gap-1">
                    <AlertCircle className="w-4 h-4" />
                    Hóa đơn đã tạo QR code. Vui lòng chọn "Chuyển khoản QR (Sepay)" để thanh toán.
                  </p>
                )}
                {invoice?.status === 'paid' && (
                  <p className="text-xs text-green-600 mt-2 flex items-center gap-1">
                    <CheckCircle className="w-4 h-4" />
                    Hóa đơn đã được thanh toán.
                  </p>
                )}
              </div>
              
              {/* QR Code Section */}
              {paymentMethod === 'sepay' && (
                <div className="mb-6 p-6 border-2 border-gray-200 rounded-xl bg-gradient-to-br from-blue-50 to-indigo-50">
                  {!invoice?.qr_generated && !qrData ? (
                    <div>
                      <p className="text-sm text-gray-700 mb-4">
                        Bấm nút bên dưới để tạo QR code. Bệnh nhân quét QR và chuyển khoản, hệ thống sẽ tự động cập nhật trạng thái thanh toán.
                      </p>
                      <button 
                        onClick={generateQR} 
                        disabled={generatingQR || invoice?.locked}
                        className={`w-full px-4 py-3 rounded-xl text-white font-semibold transition-all shadow-lg hover:shadow-xl ${generatingQR || invoice?.locked ? 'bg-gray-400' : 'bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700'}`}
                      >
                        {generatingQR ? 'Đang tạo QR...' : 'Tạo QR Code'}
                      </button>
                    </div>
                  ) : (
                    <div>
                      <p className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2">
                        <QrCode className="w-5 h-5" />
                        QR Code đã được tạo:
                      </p>
                      {qrData?.qr_data_url ? (
                        <div className="text-center mb-4">
                          <img 
                            src={qrData.qr_data_url} 
                            alt="QR Code" 
                            className="mx-auto border-2 border-gray-300 rounded-xl p-2 bg-white shadow-lg"
                            style={{ maxWidth: '300px' }}
                          />
                        </div>
                      ) : invoice?.qr_data?.qr_data_url ? (
                        <div className="text-center mb-4">
                          <img 
                            src={invoice.qr_data.qr_data_url} 
                            alt="QR Code" 
                            className="mx-auto border-2 border-gray-300 rounded-xl p-2 bg-white shadow-lg"
                            style={{ maxWidth: '300px' }}
                          />
                        </div>
                      ) : null}
                      {(qrData?.is_mock || invoice?.qr_data?.is_mock) && (
                        <div className="mb-4 p-3 bg-yellow-100 border-2 border-yellow-300 rounded-xl text-xs text-yellow-800">
                          ⚠️ <strong>QR Code Test:</strong> Đây là QR code mock để test. Khi có Sepay API key, hệ thống sẽ tự động dùng QR code thật.
                        </div>
                      )}
                      <div className="text-xs text-gray-600 space-y-2 mb-4 bg-white p-4 rounded-lg border border-gray-200">
                        <div><strong>Tài khoản:</strong> {qrData?.account_number || invoice?.qr_data?.account_number || 'N/A'}</div>
                        <div><strong>Chủ TK:</strong> {qrData?.account_name || invoice?.qr_data?.account_name || 'N/A'}</div>
                        <div><strong>Ngân hàng:</strong> {qrData?.bank_name || invoice?.qr_data?.bank_name || 'MBBank'}</div>
                        <div><strong>Số tiền:</strong> {Number(invoice.total_amount || 0).toLocaleString('vi-VN')}₫</div>
                        <div><strong>Nội dung CK:</strong> {invoice.code || 'N/A'}</div>
                      </div>
                      {invoice?.status !== 'paid' && (
                        <div className="p-3 bg-blue-50 border border-blue-100 rounded-xl text-center text-sm text-blue-700">
                          Hệ thống đang tự động kiểm tra thanh toán mỗi 5 giây.
                          {autoCheckingPayment && (
                            <span className="ml-2 inline-flex items-center gap-1 text-xs text-blue-600">
                              <span className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></span>
                              Đang kiểm tra...
                            </span>
                          )}
                        </div>
                      )}
                      {invoice?.status === 'paid' && (
                        <div className="p-4 bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-200 rounded-xl text-center">
                          <CheckCircle className="w-8 h-8 text-green-600 mx-auto mb-2" />
                          <p className="text-green-700 font-bold">Đã thanh toán thành công!</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-end gap-3">
                <button 
                  onClick={() => { 
                    setShowPaymentModal(false)
                    setSelectedEncounter(null)
                    setInvoice(null)
                    setQrData(null)
                  }} 
                  className="px-6 py-3 border-2 border-gray-300 rounded-xl hover:bg-gray-50 transition-all font-semibold"
                >
                  Đóng
                </button>
                {paymentMethod === 'cash' && (
                  <button 
                    disabled={paying || invoice?.locked} 
                    onClick={processPayment} 
                    className={`px-6 py-3 rounded-xl text-white font-semibold transition-all shadow-lg hover:shadow-xl ${paying || invoice?.locked ? 'bg-emerald-300' : 'bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700'}`}
                  >
                    {paying ? 'Đang xử lý...' : 'Xác nhận thanh toán'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default StaffOrders
