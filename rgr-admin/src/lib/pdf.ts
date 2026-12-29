import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'

export type DocumentKind =
  | 'INVOICE'
  | 'PAYMENT_RECEIPT'
  | 'HANDOVER_SLIP'
  | 'RETURN_RECEIPT'
  | 'DEPOSIT_REFUND'

export interface BookingPdfPayload {
  reference: string
  bookingCode?: string | null
  customerName: string
  customerPhone: string
  customerEmail?: string | null
  address?: string | null
  cameraModel: string
  lens?: string | null
  accessories?: string[]
  quantity: number
  bookingDate: string
  bookingTime: string
  returnDate: string
  returnTime: string
  rentalAmount: number
  paidAmount: number
  securityDeposit: number
  refundedDepositAmount: number
  lateFee: number
  damageFee: number
  missingItemsFee: number
}

const TITLES: Record<DocumentKind, string> = {
  INVOICE: 'RENTAL TAX INVOICE',
  PAYMENT_RECEIPT: 'PAYMENT RECEIPT',
  HANDOVER_SLIP: 'EQUIPMENT HANDOVER SLIP',
  RETURN_RECEIPT: 'EQUIPMENT RETURN RECEIPT',
  DEPOSIT_REFUND: 'SECURITY DEPOSIT REFUND RECEIPT',
}

function inr(n: number): string {
  return `INR ${Math.round(n).toLocaleString('en-IN')}`
}

export function generateBookingPdf(kind: DocumentKind, b: BookingPdfPayload) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  const docNum = `RGR-${kind.slice(0, 3)}-${b.reference.replace('RGR-REQ-', '')}`

  // Header Banner
  doc.setFillColor(9, 9, 11)
  doc.rect(0, 0, 210, 34, 'F')

  doc.setTextColor(245, 184, 46)
  doc.setFontSize(18)
  doc.setFont('helvetica', 'bold')
  doc.text('RGR CAMERA RENTAL', 14, 15)

  doc.setTextColor(200, 200, 205)
  doc.setFontSize(9)
  doc.setFont('helvetica', 'normal')
  doc.text('Coimbatore, Tamil Nadu | +91 98400 00000 | admin@rgr.com', 14, 22)

  doc.setTextColor(255, 255, 255)
  doc.setFontSize(11)
  doc.setFont('helvetica', 'bold')
  doc.text(TITLES[kind], 196, 15, { align: 'right' })

  doc.setFontSize(9)
  doc.setFont('helvetica', 'normal')
  doc.text(`Doc #: ${docNum}`, 196, 22, { align: 'right' })
  doc.text(`Date: ${new Date().toLocaleDateString('en-IN')}`, 196, 27, { align: 'right' })

  // Customer & Booking Info
  doc.setTextColor(20, 20, 25)
  doc.setFontSize(10)
  doc.setFont('helvetica', 'bold')
  doc.text('Customer Details', 14, 44)
  doc.text('Booking Summary', 110, 44)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.text(`Name: ${b.customerName}`, 14, 50)
  doc.text(`Phone: ${b.customerPhone}`, 14, 55)
  if (b.customerEmail) doc.text(`Email: ${b.customerEmail}`, 14, 60)
  if (b.address) doc.text(`Address: ${b.address.slice(0, 48)}`, 14, 65)

  doc.text(`Reference: ${b.reference}`, 110, 50)
  doc.text(`Pickup Code: ${b.bookingCode || 'Pending'}`, 110, 55)
  doc.text(`Pickup: ${b.bookingDate} ${b.bookingTime}`, 110, 60)
  doc.text(`Return: ${b.returnDate} ${b.returnTime}`, 110, 65)

  // Equipment & Financials Table
  const rows: [string, string, string][] = [
    [`${b.cameraModel} (x${b.quantity})`, b.lens || 'Standard Kit', inr(b.rentalAmount)],
  ]
  if (b.accessories && b.accessories.length > 0) {
    rows.push(['Accessories', b.accessories.join(', '), 'Included'])
  }
  if (b.securityDeposit > 0) {
    rows.push(['Refundable Security Deposit', 'Held against equipment safety', inr(b.securityDeposit)])
  }
  if (b.lateFee > 0) rows.push(['Late Return Fee', 'Overdue hours/days charge', inr(b.lateFee)])
  if (b.damageFee > 0) rows.push(['Damage Charge', 'Post-return inspection', inr(b.damageFee)])
  if (b.missingItemsFee > 0) rows.push(['Missing Accessories Fee', 'Post-return inspection', inr(b.missingItemsFee)])

  autoTable(doc, {
    startY: 75,
    head: [['Item / Description', 'Details', 'Amount']],
    body: rows,
    theme: 'grid',
    headStyles: { fillColor: [24, 24, 27], textColor: [245, 184, 46], fontStyle: 'bold' },
    styles: { fontSize: 9, cellPadding: 3 },
    columnStyles: { 2: { halign: 'right' } },
  })

  const finalY = (doc as any).lastAutoTable?.finalY ?? 130
  const totalDue = b.rentalAmount + b.lateFee + b.damageFee + b.missingItemsFee
  const balance = Math.max(0, totalDue - b.paidAmount)
  const refundable = Math.max(0, b.securityDeposit - b.lateFee - b.damageFee - b.missingItemsFee)

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(10)
  doc.text(`Total Rental & Fees: ${inr(totalDue)}`, 196, finalY + 10, { align: 'right' })
  doc.text(`Paid Amount: ${inr(b.paidAmount)}`, 196, finalY + 16, { align: 'right' })
  doc.text(`Remaining Balance: ${inr(balance)}`, 196, finalY + 22, { align: 'right' })
  if (b.securityDeposit > 0) {
    doc.text(`Security Deposit Held: ${inr(b.securityDeposit)} | Refunded: ${inr(b.refundedDepositAmount)} | Eligible Refund: ${inr(refundable)}`, 196, finalY + 28, { align: 'right' })
  }

  // Terms & Signatures
  const sigY = Math.min(255, finalY + 46)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(9)
  doc.text('Terms & Conditions', 14, sigY)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.text('1. Original Government ID proof is mandatory at equipment handover.', 14, sigY + 5)
  doc.text('2. Equipment must be returned on time with all accessories in original condition.', 14, sigY + 10)
  doc.text('3. Late returns and physical/water damage will be deducted from the security deposit.', 14, sigY + 15)

  doc.line(14, sigY + 32, 74, sigY + 32)
  doc.text('Customer Signature', 14, sigY + 37)

  doc.line(136, sigY + 32, 196, sigY + 32)
  doc.text('Authorized RGR Staff', 136, sigY + 37)

  doc.save(`${docNum}.pdf`)
}
