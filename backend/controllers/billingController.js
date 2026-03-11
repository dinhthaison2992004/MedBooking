const { sequelize } = require('../config/database')
const { Op } = require('sequelize')
const { Invoice, InvoiceItem, Encounter, Patient, LabOrder, LabPackage, Prescription, PrescriptionItem, Medication, Appointment, AppointmentSlot, PackageBooking, Payment } = require('../models')
const { generateQRCode } = require('../utils/sepay')

// Helper: Tạo mã hóa đơn tự động (INV_2025_00345)
const generateInvoiceCode = async () => {
  const year = new Date().getFullYear()
  const prefix = `INV_${year}_`
  
  // Tìm hóa đơn có mã lớn nhất trong năm
  const lastInvoice = await Invoice.findOne({
    where: {
      code: { [Op.like]: `${prefix}%` }
    },
    order: [['code', 'DESC']],
    limit: 1
  })
  
  let nextNumber = 1
  if (lastInvoice && lastInvoice.code) {
    const lastNumber = parseInt(lastInvoice.code.replace(prefix, '')) || 0
    nextNumber = lastNumber + 1
  }
  
  return `${prefix}${String(nextNumber).padStart(5, '0')}`
}

// Export để dùng ở controller khác
exports.generateInvoiceCode = generateInvoiceCode

// POST /api/billing/invoices { encounter_id }
exports.createInvoice = async (req, res) => {
  const t = await sequelize.transaction()
  try {
    const { encounter_id } = req.body
    if (!encounter_id) {
      await t.rollback()
      return res.status(400).json({ message: 'encounter_id is required' })
    }

    const encounter = await Encounter.findByPk(encounter_id, {
      include: [
        { model: Patient },
        { model: LabOrder }, // Không include LabPackage vì không có association, sẽ tìm bằng test_code
        { model: Prescription, include: [{ model: PrescriptionItem, include: [{ model: Medication }] }] }
      ],
      transaction: t
    })

    if (!encounter) {
      await t.rollback()
      return res.status(404).json({ message: 'Encounter not found' })
    }

    // Check if invoice already exists
    const existing = await Invoice.findOne({ where: { encounter_id }, transaction: t })
    if (existing) {
      await t.rollback()
      return res.status(400).json({ message: 'Invoice already exists for this encounter' })
    }

    const items = []
    let subtotal = 0

    // 1. Lab packages (only lab tests requested by doctor)
    if (encounter.LabOrders && encounter.LabOrders.length) {
      for (const labOrder of encounter.LabOrders) {
        // Try resolve by test_code -> LabPackage.code
        let resolvedPackage = null
        if (labOrder.test_code) {
          resolvedPackage = await LabPackage.findOne({ where: { code: labOrder.test_code }, transaction: t })
        }
        if (resolvedPackage && resolvedPackage.price) {
          const price = Number(resolvedPackage.price) || 0
          if (price > 0) {
            items.push({
              item_type: 'lab',
              ref_id: labOrder.id,
              description: `Gói xét nghiệm: ${resolvedPackage.name}`,
              quantity: 1,
              unit_price: price,
              amount: price
            })
            subtotal += price
          }
        }
        // Custom lab test (no package) - skip, no fee
      }
    }

    // 2. Prescription items (medications)
    if (encounter.Prescriptions && encounter.Prescriptions.length) {
      for (const presc of encounter.Prescriptions) {
        if (presc.PrescriptionItems && presc.PrescriptionItems.length) {
          for (const item of presc.PrescriptionItems) {
            const unitPrice = Number(item.unit_price) || 0
            const quantity = Number(item.quantity) || 0
            const amount = unitPrice * quantity
            if (amount > 0) {
              items.push({
                item_type: 'medication',
                ref_id: item.id,
                description: `${item.Medication?.name || 'Thuốc'} - ${item.dosage || ''} - ${item.frequency || ''}`,
                quantity: quantity,
                unit_price: unitPrice,
                amount: amount
              })
              subtotal += amount
            }
          }
        }
      }
    }

    // Generate invoice code
    const invoiceCode = await generateInvoiceCode()
    
    // Create invoice
    const invoice = await Invoice.create({
      code: invoiceCode,
      encounter_id: encounter.id,
      patient_id: encounter.patient_id,
      status: 'unpaid',
      subtotal: subtotal,
      tax_amount: 0,
      total_amount: subtotal,
      locked: false,
      qr_generated: false
    }, { transaction: t })

    // Create invoice items
    for (const item of items) {
      await InvoiceItem.create({
        invoice_id: invoice.id,
        item_type: item.item_type,
        ref_id: item.ref_id,
        description: item.description,
        quantity: item.quantity,
        unit_price: item.unit_price
      }, { transaction: t })
    }

    await t.commit()
    const created = await Invoice.findByPk(invoice.id, {
      include: [{ model: InvoiceItem }, { model: Encounter }, { model: Patient }]
    })
    return res.status(201).json(created)
  } catch (e) {
    await t.rollback()
    return res.status(500).json({ message: e.message })
  }
}

// GET /api/billing/invoices/:id
exports.getInvoice = async (req, res) => {
  try {
    const { id } = req.params
    const invoice = await Invoice.findByPk(id, {
      include: [
        { model: InvoiceItem },
        { model: Encounter, include: [{ model: Patient }] },
        { model: Patient },
        { model: Payment }
      ]
    })
    if (!invoice) return res.status(404).json({ message: 'Invoice not found' })
    return res.json(invoice)
  } catch (e) {
    return res.status(500).json({ message: e.message })
  }
}

// POST /api/billing/payments { invoice_id, method, amount }
exports.createPayment = async (req, res) => {
  const t = await sequelize.transaction()
  try {
    const { invoice_id, method, amount } = req.body
    if (!invoice_id || !method || !amount) {
      await t.rollback()
      return res.status(400).json({ message: 'invoice_id, method, and amount are required' })
    }

    const allowedMethods = ['cash', 'bank', 'sepay']
    if (!allowedMethods.includes(method)) {
      await t.rollback()
      return res.status(400).json({ message: 'Invalid payment method' })
    }

    // Bảo vệ: Không cho staff tự bấm "Đã thanh toán" cho Sepay
    // Sepay phải được xử lý qua webhook tự động
    if (method === 'sepay') {
      await t.rollback()
      return res.status(400).json({ message: 'Sepay payment must be processed via webhook automatically' })
    }

    // Lấy invoice với lock (không include để tránh lỗi PostgreSQL)
    const invoice = await Invoice.findByPk(invoice_id, {
      transaction: t,
      lock: t.LOCK.UPDATE
    })

    if (!invoice) {
      await t.rollback()
      return res.status(404).json({ message: 'Invoice not found' })
    }

    if (invoice.status === 'paid') {
      await t.rollback()
      return res.status(400).json({ message: 'Invoice already paid' })
    }

    const paymentAmount = Number(amount) || 0
    if (paymentAmount <= 0) {
      await t.rollback()
      return res.status(400).json({ message: 'Invalid payment amount' })
    }

    // Bảo vệ: Nếu hóa đơn đã khóa (đã tạo QR), không cho thanh toán tiền mặt
    if (invoice.locked && method === 'cash') {
      await t.rollback()
      return res.status(400).json({ message: 'Invoice is locked. Please use QR payment or contact admin' })
    }

    // Create payment
    const payment = await Payment.create({
      invoice_id: invoice.id,
      method: method,
      amount: paymentAmount,
      status: 'success',
      paid_at: new Date(),
      processed_by: 'staff'
    }, { transaction: t })

    // Update invoice status
    const totalPaid = Number(invoice.total_amount) || 0
    const now = new Date()
    if (paymentAmount >= totalPaid) {
      await invoice.update({ 
        status: 'paid',
        payment_method: method,
        paid_at: now
      }, { transaction: t })
    } else {
      await invoice.update({ status: 'partially_paid' }, { transaction: t })
    }

    // Update encounter and appointment if fully paid
    // Load Encounter riêng vì đã bỏ include để tránh lỗi lock
    if (paymentAmount >= totalPaid && invoice.encounter_id) {
      const encounter = await Encounter.findByPk(invoice.encounter_id, {
        include: [{ model: Appointment }],
        transaction: t
      })
      if (encounter) {
        if (!encounter.ended_at) {
          await encounter.update({ ended_at: new Date() }, { transaction: t })
        }
        if (encounter.Appointment) {
          await encounter.Appointment.update({ status: 'completed' }, { transaction: t })
        }
      }
    }

    await t.commit()
    const created = await Payment.findByPk(payment.id, {
      include: [{ model: Invoice }]
    })
    return res.status(201).json(created)
  } catch (e) {
    await t.rollback()
    return res.status(500).json({ message: e.message })
  }
}

// GET /api/billing/encounters/waiting-payment
exports.getWaitingPaymentEncounters = async (req, res) => {
  try {
    const Profile = require('../models/Profile')
    const encounters = await Encounter.findAll({
      where: {
        ended_at: { [Op.ne]: null }
      },
      include: [
        { model: Patient, include: [{ model: Profile, attributes: ['full_name', 'phone'] }] },
        { model: Invoice },
        // Do NOT include LabPackage here because there is no association; resolve manually
        { model: LabOrder },
        { model: Prescription, include: [{ model: PrescriptionItem, include: [{ model: Medication }] }] }
      ],
      order: [['ended_at', 'DESC']]
    })

    // Resolve LabPackage prices for each LabOrder
    for (const encounter of encounters) {
      if (encounter.LabOrders && encounter.LabOrders.length) {
        for (const labOrder of encounter.LabOrders) {
          if (labOrder.test_code) {
            const pkg = await LabPackage.findOne({ where: { code: labOrder.test_code } })
            if (pkg) {
              // Add price info to labOrder object (not persisted, just for response)
              labOrder.dataValues.labPackagePrice = Number(pkg.price) || 0
              labOrder.dataValues.labPackageName = pkg.name
            }
          }
        }
      }
    }

    // Filter: encounters that don't have invoice OR have unpaid invoice
    const filtered = encounters.filter(e => {
      if (!e.Invoices || e.Invoices.length === 0) {
        return true // No invoice yet
      }
      // Has invoice but not fully paid
      const hasUnpaidInvoice = e.Invoices.some(inv => inv.status !== 'paid')
      return hasUnpaidInvoice
    })

    return res.json(filtered)
  } catch (e) {
    return res.status(500).json({ message: e.message })
  }
}

// POST /api/billing/invoices/:id/generate-qr - Tạo QR code cho thanh toán Sepay
exports.generateQRCode = async (req, res) => {
  const t = await sequelize.transaction()
  try {
    const { id } = req.params
    // Lấy invoice trước (không include để tránh lỗi lock với outer join)
    const invoice = await Invoice.findByPk(id, {
      transaction: t,
      lock: t.LOCK.UPDATE
    })

    if (!invoice) {
      await t.rollback()
      return res.status(404).json({ message: 'Invoice not found' })
    }

    if (invoice.status === 'paid') {
      await t.rollback()
      return res.status(400).json({ message: 'Invoice already paid' })
    }

    // Nếu đã tạo QR rồi, kiểm tra xem có phải QR mock không
    // Nếu là QR mock (is_mock: true), tạo lại QR thật từ Sepay
    if (invoice.qr_generated && invoice.qr_data) {
      const isOldMock = invoice.qr_data.is_mock === true
      
      if (isOldMock) {
        console.log('🔄 QR code cũ là mock, tạo lại QR thật từ Sepay...')
        // Tiếp tục tạo QR mới (không return)
      } else {
        // QR thật rồi, trả về QR cũ
        await t.commit()
        return res.json({
          message: 'QR code already generated',
          qr_data: invoice.qr_data,
          invoice: invoice
        })
      }
    }

    // Tạo QR code từ Sepay (hoặc mock nếu chưa có API key)
    let qrData
    try {
      qrData = await generateQRCode({
        amount: Number(invoice.total_amount),
        content: invoice.code, // Nội dung chuyển khoản = mã hóa đơn
        invoiceCode: invoice.code
      })
    } catch (qrError) {
      await t.rollback()
      console.error('❌ Generate QR error:', qrError)
      return res.status(500).json({ 
        message: qrError.message || 'Failed to generate QR code',
        details: qrError.toString()
      })
    }

    // Cập nhật hóa đơn: lưu QR data và khóa hóa đơn
    await invoice.update({
      qr_generated: true,
      qr_data: qrData,
      locked: true // Khóa hóa đơn sau khi tạo QR (bảo vệ)
    }, { transaction: t })

    await t.commit()

    // Reload để trả về đầy đủ (sau khi commit, không cần lock nữa)
    const updated = await Invoice.findByPk(id, {
      include: [
        { model: InvoiceItem }, 
        { model: Patient },
        { model: Encounter }
      ]
    })

    return res.json({
      message: 'QR code generated successfully',
      qr_data: qrData,
      invoice: updated
    })
  } catch (e) {
    await t.rollback()
    console.error('❌ Generate QR error:', e)
    return res.status(500).json({ message: e.message || 'Failed to generate QR code' })
  }
}

// POST /api/sepay/webhook - Webhook từ Sepay để tự động đánh dấu thanh toán
// Lưu ý: Sepay có thể gửi webhook nhiều lần hoặc từ nhiều webhook config (cùng URL)
// Hệ thống đã có cơ chế kiểm tra transaction_id trùng nên an toàn
exports.handleSepayWebhook = async (req, res) => {
  const t = await sequelize.transaction()
  try {
    console.log('📨 Received Sepay webhook:', {
      headers: req.headers,
      body: req.body,
      timestamp: new Date().toISOString()
    })

    const { verifyWebhookSignature, SEPAY_CONFIG } = require('../utils/sepay')
    
    // Verify webhook signature (bảo mật)
    // Sepay có thể gửi signature trong header 'x-sepay-signature' hoặc 'authorization'
    const signature = req.headers['x-sepay-signature'] || 
                      req.headers['authorization'] || 
                      req.headers['x-signature']
    
    // Nếu có webhookSecret, verify signature. Nếu không có thì skip (để test)
    if (SEPAY_CONFIG.webhookSecret && signature) {
      if (!verifyWebhookSignature(req.body, signature)) {
        await t.rollback()
        console.error('❌ Invalid webhook signature')
        return res.status(401).json({ message: 'Invalid signature' })
      }
    } else {
      console.warn('⚠️ Webhook signature verification skipped (no secret configured)')
    }

    // Sepay webhook format: { gateway, transactionDate, accountNumber, content, transferAmount, referenceCode, id }
    // Extract fields từ webhook Sepay
    const content = req.body.content || '' // Nội dung chuyển khoản
    const transferAmount = req.body.transferAmount || req.body.amount || 0
    const transactionDate = req.body.transactionDate || req.body.transaction_time
    const accountNumber = req.body.accountNumber || req.body.account_number
    const referenceCode = req.body.referenceCode || req.body.id || req.body.transaction_id
    const gateway = req.body.gateway || ''

    console.log('📋 Processing webhook:', {
      content,
      transferAmount,
      referenceCode,
      accountNumber,
      transactionDate
    })

    // Extract mã hóa đơn từ content
    // Content có thể là: "INV202500001   Ma giao dich  Trace174354 Trace 174354"
    // Database format: "INV_2025_00001" (có underscore)
    // Sepay format: "INV202500001" (không underscore)
    // Cần normalize để so sánh
    
    let invoiceCode = content.trim()
    
    // Tìm pattern INV... (có thể là INV202500001, INV_2025_00001, v.v.)
    const invoiceCodeMatch = content.match(/INV[\d_]+/i)
    if (invoiceCodeMatch) {
      invoiceCode = invoiceCodeMatch[0].toUpperCase()
      console.log('🔍 Extracted invoice code from content:', invoiceCode, '(original:', content, ')')
    } else {
      // Nếu không tìm thấy pattern, dùng toàn bộ content (có thể đã là mã hóa đơn)
      invoiceCode = content.trim().split(/\s+/)[0].toUpperCase() // Lấy phần đầu tiên (trước khoảng trắng)
      console.log('⚠️ No pattern match, using first part of content:', invoiceCode)
    }

    // Normalize mã hóa đơn: Bỏ underscore, chỉ lấy số để so sánh
    // INV_2025_00001 → 202500001
    // INV202500001 → 202500001
    const normalizeInvoiceCode = (code) => {
      return code.replace(/^INV[_\s]*/i, '').replace(/_/g, '').replace(/\s+/g, '')
    }
    
    const normalizedCode = normalizeInvoiceCode(invoiceCode)
    console.log('🔢 Normalized invoice code:', normalizedCode, '(from:', invoiceCode, ')')

    // Tìm hóa đơn: Thử exact match trước
    let invoice = await Invoice.findOne({
      where: { 
        code: invoiceCode, // Thử exact match trước
        status: { [Op.ne]: 'paid' } // Chưa thanh toán
      },
      transaction: t,
      lock: t.LOCK.UPDATE
    })

    // Nếu không tìm thấy exact match, tìm bằng normalized code
    // Dùng LIKE để tìm invoice có code chứa phần số khớp
    if (!invoice && normalizedCode) {
      console.log('⚠️ Exact match not found, searching by normalized code:', normalizedCode)
      
      // Tìm invoice có code chứa phần số (ví dụ: INV_2025_00001 chứa 202500001)
      // Hoặc dùng pattern: tìm invoice có code match với pattern số
      const numberPattern = normalizedCode // 202500001
      
      // Thử tìm bằng LIKE với pattern số (có thể có underscore)
      // INV_2025_00001 → chứa 2025 và 00001
      const yearPart = numberPattern.substring(0, 4) // 2025
      const numberPart = numberPattern.substring(4) // 00001
      
      if (yearPart && numberPart) {
        // Tìm invoice có format INV_YYYY_NNNNN hoặc INVYYYYNNNNN
        invoice = await Invoice.findOne({
          where: {
            [Op.and]: [
              { code: { [Op.like]: `%${yearPart}%` } },
              { code: { [Op.like]: `%${numberPart}%` } },
              { status: { [Op.ne]: 'paid' } }
            ]
          },
          transaction: t,
          lock: t.LOCK.UPDATE
        })
        
        // Nếu tìm thấy, verify lại bằng normalized code
        if (invoice) {
          const invNormalized = normalizeInvoiceCode(invoice.code || '')
          if (invNormalized !== normalizedCode) {
            console.log('⚠️ Found invoice but normalized code mismatch:', invNormalized, 'vs', normalizedCode)
            invoice = null // Reset để tìm lại
          } else {
            console.log('✅ Found invoice by normalized code:', invoice.code, 'matches', normalizedCode)
          }
        }
      }
      
      // Nếu vẫn không tìm thấy, thử tìm tất cả và normalize (fallback)
      if (!invoice) {
        console.log('⚠️ Pattern search failed, trying full scan...')
        const unpaidInvoices = await Invoice.findAll({
          where: { 
            status: { [Op.ne]: 'paid' }
          },
          transaction: t
        })
        
        for (const inv of unpaidInvoices) {
          const invNormalized = normalizeInvoiceCode(inv.code || '')
          if (invNormalized === normalizedCode) {
            // Reload với lock
            invoice = await Invoice.findByPk(inv.id, {
              transaction: t,
              lock: t.LOCK.UPDATE
            })
            console.log('✅ Found invoice by normalized code (full scan):', invoice.code, 'matches', normalizedCode)
            break
          }
        }
      }
    }

    if (!invoice) {
      await t.rollback()
      console.error('❌ Invoice not found for content:', content, '(extracted code:', invoiceCode, ')')
      return res.status(404).json({ 
        message: 'Invoice not found',
        extracted_code: invoiceCode,
        original_content: content
      })
    }

    console.log('✅ Found invoice:', invoice.code, 'for extracted code:', invoiceCode)

    // Kiểm tra số tiền phải khớp
    const receivedAmount = Number(transferAmount) || 0
    const invoiceAmount = Number(invoice.total_amount) || 0
    
    if (Math.abs(receivedAmount - invoiceAmount) > 1000) { // Cho phép sai số 1000đ
      await t.rollback()
      console.error('❌ Amount mismatch:', { receivedAmount, invoiceAmount, invoice_code: invoice.code })
      return res.status(400).json({ message: 'Amount mismatch' })
    }

    // Kiểm tra transaction đã xử lý chưa (tránh xử lý trùng)
    // Dùng referenceCode hoặc id từ Sepay làm transaction_id
    const transactionId = String(referenceCode || req.body.id || '')
    
    const existingPayment = await Payment.findOne({
      where: { 
        [Op.or]: [
          { sepay_transaction_id: transactionId },
          { sepay_transaction_id: String(req.body.id || '') },
          { sepay_transaction_id: String(req.body.referenceCode || '') }
        ]
      },
      transaction: t
    })

    if (existingPayment) {
      await t.rollback()
      console.log('✅ Transaction already processed (ignored duplicate):', transactionId)
      return res.json({ 
        message: 'Transaction already processed',
        transaction_id: transactionId,
        invoice_id: existingPayment.invoice_id
      })
    }

    // Tạo payment record
    const payment = await Payment.create({
      invoice_id: invoice.id,
      method: 'sepay',
      amount: receivedAmount,
      status: 'success',
      paid_at: transactionDate ? new Date(transactionDate) : new Date(),
      sepay_transaction_id: transactionId,
      sepay_content: content,
      webhook_data: req.body, // Backup webhook data
      processed_by: 'webhook'
    }, { transaction: t })

    // Cập nhật hóa đơn: đánh dấu đã thanh toán
    await invoice.update({
      status: 'paid',
      payment_method: 'sepay',
      paid_at: transactionDate ? new Date(transactionDate) : new Date()
    }, { transaction: t })

    // Cập nhật encounter và appointment nếu đã thanh toán đủ
    // Load Encounter riêng vì đã bỏ include để tránh lỗi lock
    if (invoice.encounter_id) {
      const encounter = await Encounter.findByPk(invoice.encounter_id, {
        include: [{ model: Appointment }],
        transaction: t
      })
      if (encounter) {
        if (!encounter.ended_at) {
          await encounter.update({ ended_at: new Date() }, { transaction: t })
        }
        if (encounter.Appointment) {
          await encounter.Appointment.update({ status: 'completed' }, { transaction: t })
        }
      }
    }

    // Cập nhật PackageBooking hoặc Appointment nếu invoice liên quan
    const invoiceItems = await InvoiceItem.findAll({
      where: { invoice_id: invoice.id },
      transaction: t
    })
    
    for (const item of invoiceItems) {
      // Xử lý package booking: khi thanh toán Sepay xong thì tự ĐÃ XÁC NHẬN,
      // còn trạng thái HOÀN THÀNH sẽ do nhân viên ấn sau khi khám xong.
      if (item.item_type === 'lab' && item.ref_id) {
        const booking = await PackageBooking.findByPk(item.ref_id, { transaction: t })
        if (booking && booking.status === 'pending') {
          await booking.update({ status: 'confirmed' }, { transaction: t })
          console.log('✅ Updated PackageBooking status to confirmed (auto by Sepay):', booking.id, 'package_type:', booking.package_type)
          
          // Gửi thông báo cho bệnh nhân
          try {
            const notificationController = require('./notificationController')
            await notificationController.notifyPatientPackageBookingCreated(booking.id)
          } catch (notifError) {
            console.error('❌ Error sending notification:', notifError)
          }
        }
      }
      
      // Xử lý appointment
      if (item.item_type === 'consultation' && item.ref_id) {
        const appointment = await Appointment.findByPk(item.ref_id, { transaction: t })
        if (appointment && appointment.status === 'pending') {
          await appointment.update({ status: 'confirmed' }, { transaction: t })
          console.log('✅ Updated Appointment status to confirmed:', appointment.id)
          
          // Đóng slot nếu đã đầy
          const slot = await AppointmentSlot.findByPk(appointment.slot_id, { transaction: t })
          if (slot) {
            const takenCount = await Appointment.count({ where: { slot_id: slot.id }, transaction: t })
            if (takenCount >= slot.capacity) {
              await slot.update({ status: 'closed' }, { transaction: t })
            }
          }
          
          // Gửi thông báo cho bác sĩ và bệnh nhân
          try {
            const notificationController = require('./notificationController')
            await notificationController.notifyDoctorNewAppointment(appointment.id)
            await notificationController.notifyPatientAppointmentCreated(appointment.id)
          } catch (notifError) {
            console.error('❌ Error sending notification:', notifError)
          }
        }
      }
    }

    await t.commit()

    console.log('✅ Webhook processed successfully:', {
      invoice_code: invoice.code,
      extracted_code: invoiceCode,
      transaction_id: transactionId,
      amount: receivedAmount,
      account_number: accountNumber,
      original_content: content,
      processed_at: new Date().toISOString()
    })

    // TODO: Gửi thông báo cho staff (notification)
    // notifyStaff(`Hóa đơn #${invoice.code} đã thanh toán thành công qua Sepay`)

    return res.json({ 
      success: true,
      message: 'Payment processed successfully',
      invoice_code: invoice.code,
      transaction_id: transactionId,
      amount: receivedAmount,
      extracted_code: invoiceCode
    })
  } catch (e) {
    await t.rollback()
    console.error('❌ Webhook processing error:', e)
    return res.status(500).json({ message: e.message || 'Webhook processing failed' })
  }
}

