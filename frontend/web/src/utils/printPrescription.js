
export const printPrescription = (encounter, patientProfile) => {
    if (!encounter) return;

    const p = patientProfile || {};
    const birthYear = p.dob ? new Date(p.dob).getFullYear() : (p.age ? new Date().getFullYear() - p.age : '....');
    const gender = p.gender === 'male' || p.gender === 'MALE' ? 'Nam' : (p.gender === 'female' || p.gender === 'FEMALE' ? 'Nữ' : 'Khác');
    const address = p.address || '..................................................';

    const today = new Date();
    const day = today.getDate();
    const month = today.getMonth() + 1;
    const year = today.getFullYear();

    // Handle different data structures (backend API vs frontend state)
    // Dashboard often has 'prescriptions', PatientRecord has 'Prescriptions` (capitalized)
    const prescriptions = encounter.prescriptions || encounter.Prescriptions || [];

    // Doctor name handling
    const doctorName = encounter.doctor?.name || encounter.Doctor?.Profile?.full_name || '....................';

    // Diagnosis handling
    const diagnosisList = encounter.diagnoses || encounter.Diagnoses || [];
    const diagnosisText = diagnosisList.length > 0
        ? diagnosisList.map(d => d.description).join(', ')
        : (encounter.summary || '....................');

    const htmlContent = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <title>Đơn Thuốc - ${p.full_name || 'Patient'}</title>
        <style>
          body { font-family: 'Times New Roman', serif; padding: 40px; color: #000; font-size: 13pt; line-height: 1.3; max-width: 800px; margin: 0 auto; }
          .header { display: flex; justify-content: space-between; margin-bottom: 20px; border-bottom: 2px solid #000; padding-bottom: 10px; }
          .header-left { width: 60%; }
          .header-right { width: 40%; text-align: right; font-size: 11pt; }
          .facility-name { font-weight: bold; text-transform: uppercase; font-size: 14pt; margin-bottom: 5px; }
          .title { text-align: center; font-weight: bold; font-size: 24pt; margin: 30px 0; text-transform: uppercase; }
          .info-row { margin-bottom: 8px; display: flex; align-items: baseline; }
          .info-label { font-weight: bold; min-width: 80px; }
          .info-content { flex: 1; border-bottom: 1px dotted #999; padding-left: 10px; }
          
          /* Style giống mẫu */
          .patient-info { margin-bottom: 20px; }
          .row { display: flex; margin-bottom: 8px; }
          .col { flex: 1; display: flex; }
          .col-30 { width: 30%; display: flex; }
          .col-70 { width: 70%; display: flex; }
          
          .med-list { list-style-type: none; padding: 0; margin-top: 20px; margin-bottom: 20px; }
          .med-item { margin-bottom: 12px; page-break-inside: avoid; }
          .med-header { display: flex; justify-content: space-between; align-items: baseline; font-weight: bold; font-size: 14pt; }
          .med-usage { font-style: italic; margin-left: 20px; margin-top: 2px; }
          
          .footer { margin-top: 50px; display: flex; justify-content: flex-end; }
          .signature-block { text-align: center; width: 300px; }
          .date-line { font-style: italic; margin-bottom: 10px; }
          .doc-title { font-weight: bold; text-transform: uppercase; margin-bottom: 60px; }
          
          @media print {
            body { padding: 0; }
            @page { margin: 2cm; }
          }
        </style>
      </head>
      <body>
        
        <div class="header">
          <div class="header-left">
            <div class="facility-name">PHÒNG KHÁM MEDBOOKING</div>
            <div>Địa chỉ: TP.HCM</div>
            <div>SĐT: 0909123456</div>
          </div>
          <div class="header-right">
            <div>Mã hồ sơ: ${encounter.encounter_id || encounter.id}</div>
            <div>Mã BN: ${encounter.patient_id || p.id || '...'}</div>
          </div>
        </div>

        <div class="title">ĐƠN THUỐC</div>

        <div class="patient-info">
          <div class="row">
            <div class="col-70">
              <strong>Họ tên: <span style="text-transform: uppercase; font-size: 14pt;">${p.full_name || p.name || '................................'}</span></strong>
            </div>
            <div class="col-30">
              Tuổi: ${birthYear ? (year - birthYear) : '...'} &nbsp;&nbsp;&nbsp;&nbsp; Giới tính: ${gender}
            </div>
          </div>
          
          <div class="row">
            <div>Địa chỉ: ${address}</div>
          </div>
          
          <div class="row" style="margin-top: 15px;">
            <div style="font-weight: bold; margin-right: 10px;">Chẩn đoán:</div>
            <div style="flex: 1;">${diagnosisText}</div>
          </div>
        </div>

        <div class="med-list">
          ${prescriptions.flatMap(p => p.items || p.PrescriptionItems || []).map((item, index) => {
        const medName = item.medication?.name || item.Medication?.name || 'Thuốc';
        const medUnit = item.medication?.unit || item.Medication?.unit || 'Viên';
        const medStrength = item.medication?.strength || item.Medication?.strength || '';
        const quantity = item.quantity;

        // Construct usage string
        let usage = [];
        if (item.dosage) usage.push(`Liều: ${item.dosage}`);
        if (item.frequency) usage.push(item.frequency);

        // Handle time_of_day array if it exists (JSON field)
        if (item.time_of_day && Array.isArray(item.time_of_day) && item.time_of_day.length > 0) {
            const times = item.time_of_day.map(t =>
                t === 'morning' ? 'Sáng' : (t === 'afternoon' ? 'Trưa' : (t === 'evening' ? 'Chiều' : t))
            ).join(', ');
            usage.push(`(Uống: ${times})`);
        }

        if (item.duration_days) usage.push(`trong ${item.duration_days} ngày`);
        const usageStr = usage.join(', ') || 'Theo chỉ dẫn của bác sĩ';

        return `
              <div class="med-item">
                <div class="med-header">
                  <span>${index + 1}. ${medName} ${medStrength}</span>
                  <span>${quantity} ${medUnit}</span>
                </div>
                <div class="med-usage">
                  Cách dùng: ${usageStr}
                </div>
              </div>
              `;
    }).join('') || '<div style="text-align:center; font-style:italic; margin-top:30px;">(Chưa có thuốc)</div>'}
        </div>

        ${prescriptions.some(p => p.note) ? `
          <div style="margin-top:20px; font-style:italic;">
            <strong>Lời dặn:</strong> ${prescriptions.map(p => p.note).join('; ')}
          </div>
        ` : ''}

        <div class="footer">
          <div class="signature-block">
            <div class="date-line">Ngày ${day} tháng ${month} năm ${year}</div>
            <div class="doc-title">BÁC SĨ KHÁM BỆNH</div>
            <div style="font-weight:bold; margin-top:80px;">${doctorName}</div>
          </div>
        </div>

      </body>
    </html>
  `;

    const printWindow = window.open('', '_blank');
    if (printWindow) {
        printWindow.document.write(htmlContent);
        printWindow.document.close();
        printWindow.focus();
        // setTimeout to ensure content is loaded before print
        setTimeout(() => {
            printWindow.print();
            printWindow.close();
        }, 500);
    } else {
        alert('Vui lòng cho phép popup để in đơn thuốc.');
    }
};
