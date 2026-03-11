// Không cần axios vì chỉ dùng URL trực tiếp

// Sepay Configuration
// Lưu ý: Sepay không cần API key, chỉ cần cấu hình webhook URL
// QR code được tạo bằng URL trực tiếp: https://qr.sepay.vn/img?acc=STK&bank=MB&amount=SO_TIEN&des=NOI_DUNG
const SEPAY_CONFIG = {
  accountNumber: process.env.SEPAY_ACCOUNT_NUMBER || '0828258488', // Tài khoản MBBank từ Sepay
  accountName: process.env.SEPAY_ACCOUNT_NAME || 'BUI CAO QUY', // Tên chủ tài khoản
  bankName: process.env.SEPAY_BANK_NAME || 'MBBank', // Tên ngân hàng
  webhookSecret: process.env.SEPAY_WEBHOOK_SECRET || '' // Secret để verify webhook signature (optional)
};

// Log config khi khởi động
console.log('🔧 Sepay Configuration:', {
  accountNumber: SEPAY_CONFIG.accountNumber,
  accountName: SEPAY_CONFIG.accountName,
  bankName: SEPAY_CONFIG.bankName,
  hasWebhookSecret: !!SEPAY_CONFIG.webhookSecret,
  note: 'QR code được tạo bằng URL trực tiếp, không cần API key'
});

/**
 * Tạo QR code thanh toán động từ Sepay
 * @param {Object} data - { amount, content, invoiceCode }
 * @returns {Promise<Object>} { qr_code, qr_data_url, account, amount, content }
 */

/**
 * Tạo QR code từ Sepay bằng URL trực tiếp (không cần API key)
 * Format: https://qr.sepay.vn/img?acc=STK&bank=NGAN_HANG&amount=SO_TIEN&des=NOI_DUNG
 */
const generateQRCode = async (data) => {
  const { amount, content, invoiceCode } = data;
  
  try {
    console.log('📞 Generating Sepay QR code via URL...', {
      account: SEPAY_CONFIG.accountNumber,
      amount: amount,
      content: content || invoiceCode
    });

    // Tạo QR code URL trực tiếp từ Sepay (không cần API key)
    // Format: https://qr.sepay.vn/img?acc=STK&bank=NGAN_HANG&amount=SO_TIEN&des=NOI_DUNG
    const bankCode = getBankCode(SEPAY_CONFIG.bankName);
    
    // Đảm bảo amount là số nguyên (không có dấu phẩy)
    const amountInt = Math.round(Number(amount));
    
    const qrDataUrl = `https://qr.sepay.vn/img?acc=${SEPAY_CONFIG.accountNumber}&bank=${bankCode}&amount=${amountInt}&des=${encodeURIComponent(content || invoiceCode)}`;
    
    console.log('✅ Generated Sepay QR URL (REAL):', qrDataUrl);
    console.log('📋 QR Details:', {
      account: SEPAY_CONFIG.accountNumber,
      bank: bankCode,
      amount: amountInt,
      content: content || invoiceCode
    });

    return {
      success: true,
      qr_code: `${SEPAY_CONFIG.accountNumber}|${SEPAY_CONFIG.accountName}|${amount}|${content || invoiceCode}`,
      qr_data_url: qrDataUrl,
      account_number: SEPAY_CONFIG.accountNumber,
      account_name: SEPAY_CONFIG.accountName,
      bank_name: SEPAY_CONFIG.bankName,
      amount: amount,
      content: content || invoiceCode,
      expiry_at: new Date(Date.now() + 15 * 60 * 1000).toISOString(), // 15 phút
      is_mock: false // QR code thật từ Sepay
    };
  } catch (error) {
    console.error('❌ Sepay QR generation error:', error);
    throw new Error('Không thể tạo QR code từ Sepay: ' + error.message);
  }
};

/**
 * Chuyển đổi tên ngân hàng sang mã ngân hàng theo Sepay
 */
const getBankCode = (bankName) => {
  const bankMap = {
    'MBBank': 'MB',
    'MB': 'MB',
    'Vietcombank': 'VCB',
    'VCB': 'VCB',
    'BIDV': 'BIDV',
    'Vietinbank': 'CTG',
    'CTG': 'CTG',
    'ACB': 'ACB',
    'Techcombank': 'TCB',
    'TCB': 'TCB',
    'TPBank': 'TPB',
    'TPB': 'TPB',
    'VPBank': 'VPB',
    'VPB': 'VPB',
    'Sacombank': 'STB',
    'STB': 'STB',
    'Agribank': 'VBA',
    'VBA': 'VBA'
  };
  
  return bankMap[bankName] || 'MB'; // Default là MB nếu không tìm thấy
};

/**
 * Verify webhook signature từ Sepay
 * @param {Object} payload - Webhook payload
 * @param {String} signature - Webhook signature
 * @returns {Boolean}
 */
const verifyWebhookSignature = (payload, signature) => {
  const crypto = require('crypto');
  const hmac = crypto.createHmac('sha256', SEPAY_CONFIG.webhookSecret);
  const data = JSON.stringify(payload);
  const expectedSignature = hmac.update(data).digest('hex');
  return signature === expectedSignature;
};

module.exports = {
  generateQRCode,
  verifyWebhookSignature,
  SEPAY_CONFIG
};

