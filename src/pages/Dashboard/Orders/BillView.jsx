import { Modal, Button, Grid, Typography } from 'antd';
import { PrinterOutlined } from '@ant-design/icons';
import { useRef } from 'react';

const { Text } = Typography;

const BillView = ({ order, open, onClose }) => {
  const contentRef = useRef(null);
  const screens = Grid.useBreakpoint();
  if (!order) return null;

  const isPaid = order.orderStatus === 'Paid' || order.paymentStatus === 'Paid';

  const printBill = () => {
    const pw = window.open('', '_blank');
    pw.document.write(`
      <html>
        <head>
          <title>Invoice - ${order.orderId}</title>
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body { font-family: 'Segoe UI', 'Helvetica Neue', Arial, sans-serif; padding: 40px; max-width: 900px; margin: 0 auto; background: #f5f5f5; }
            .bill { background: #fff; padding: 40px; border-radius: 4px; box-shadow: 0 2px 12px rgba(0,0,0,0.08); position: relative; overflow: hidden; }
            ${isPaid ? `.watermark { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%) rotate(-30deg); font-size: 120px; font-weight: 900; color: rgba(255, 0, 0, 0.12); pointer-events: none; white-space: nowrap; border: 8px solid rgba(255,0,0,0.2); padding: 20px 60px; border-radius: 10px; }` : ''}
            .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 30px; padding-bottom: 20px; border-bottom: 2px solid #001529; }
            .company h1 { color: #001529; font-size: 24px; margin-bottom: 4px; }
            .company p { color: #666; font-size: 12px; line-height: 1.6; }
            .invoice-info { text-align: right; }
            .invoice-info h2 { color: #001529; font-size: 20px; margin-bottom: 4px; }
            .invoice-info p { color: #666; font-size: 12px; }
            .section { margin-bottom: 24px; }
            .section h3 { font-size: 14px; color: #001529; margin-bottom: 10px; padding-bottom: 6px; border-bottom: 1px solid #eee; text-transform: uppercase; letter-spacing: 0.5px; }
            table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
            td { padding: 10px 14px; border: 1px solid #e8e8e8; font-size: 13px; }
            td:first-child { width: 160px; font-weight: 600; color: #555; background: #fafafa; }
            .total { text-align: right; font-size: 18px; font-weight: 700; color: #001529; margin-top: 10px; padding: 12px 0; border-top: 2px solid #001529; }
            .status-tag { display: inline-block; padding: 3px 12px; border-radius: 4px; font-size: 12px; font-weight: 600; }
            .status-Paid { background: #f6ffed; color: #52c41a; border: 1px solid #b7eb8f; }
            .status-Unpaid { background: #fff7e6; color: #fa8c16; border: 1px solid #ffd591; }
            .footer { text-align: center; font-size: 10px; color: #999; margin-top: 20px; padding-top: 12px; border-top: 1px solid #eee; }
            @media print { body { background: #fff; padding: 20px; } .bill { box-shadow: none; padding: 20px; } .no-print { display: none; } }
            @media (max-width: 600px) { body { padding: 10px; } .bill { padding: 16px; } .header { flex-direction: column; } .invoice-info { text-align: left; margin-top: 10px; } td:first-child { width: 100px; } }
          </style>
        </head>
        <body>
          <button class="no-print" onclick="window.print()" style="margin-bottom:20px;padding:8px 20px;font-size:14px;cursor:pointer;">Print</button>
          <div class="bill">
            ${isPaid ? '<div class="watermark">PAID</div>' : ''}
            <div class="header">
              <div class="company">
                <h1>Liaqat Engineering Workshop</h1>
                <p>Industrial Mechanical Fabrication & Repairs<br/>Est. 1998</p>
              </div>
              <div class="invoice-info">
                <h2>INVOICE</h2>
                <p><strong>Order ID:</strong> ${order.orderId || '-'}</p>
                <p><strong>Date:</strong> ${order.orderDate || new Date().toLocaleDateString('en-GB')}</p>
                <p><strong>Status:</strong> <span class="status-tag status-${order.paymentStatus === 'Paid' ? 'Paid' : 'Unpaid'}">${order.paymentStatus === 'Paid' ? 'PAID' : 'UNPAID'}</span></p>
              </div>
            </div>
            <div class="section">
              <h3>Client Details</h3>
              <table>
                <tr><td>Client Name</td><td>${order.clientName || '-'}</td></tr>
                ${order.clientPhone ? `<tr><td>Phone</td><td>${order.clientPhone}</td></tr>` : ''}
                ${order.clientEmail ? `<tr><td>Email</td><td>${order.clientEmail}</td></tr>` : ''}
                ${order.clientAddress ? `<tr><td>Address</td><td>${order.clientAddress}</td></tr>` : ''}
              </table>
            </div>
            <div class="section">
              <h3>Order Details</h3>
              <table>
                <tr><td>Order Name</td><td>${order.title || '-'}</td></tr>
                ${order.description ? `<tr><td>Description</td><td style="line-height:1.6">${order.description}</td></tr>` : ''}
                <tr><td>Deadline</td><td>${order.deadline || '-'}</td></tr>
                ${order.startDate ? `<tr><td>Start Date</td><td>${order.startDate}</td></tr>` : ''}
              </table>
            </div>
            <div class="section">
              <h3>Pricing</h3>
              <table>
                ${order.adminPrice ? `<tr><td>Admin Price</td><td>Rs. ${Number(order.adminPrice).toLocaleString()}</td></tr>` : ''}
                <tr><td>Final Price</td><td style="font-weight:700;color:#52c41a;font-size:15px;">Rs. ${Number(order.finalPrice || 0).toLocaleString()}</td></tr>
              </table>
              <div class="total">Total: Rs. ${Number(order.finalPrice || 0).toLocaleString()}/-</div>
            </div>
            <div class="section">
              <h3>Status Timeline</h3>
              <table>
                <tr><td>Placed</td><td>${order.orderDate || '-'}</td></tr>
                <tr><td>Confirmed</td><td>${order.confirmDate || '-'}</td></tr>
                <tr><td>Paid</td><td>${order.paidDate || '-'}</td></tr>
                <tr><td>Delivered</td><td>${order.deliveredDate || '-'}</td></tr>
              </table>
            </div>
            ${order.notes ? `<div class="section"><h3>Notes</h3><p style="font-size:13px;color:#555;line-height:1.6">${order.notes}</p></div>` : ''}
            <div class="footer">Generated by Liaqat Engineering Management System | ${new Date().toLocaleDateString('en-GB', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</div>
          </div>
        </body>
      </html>
    `);
    pw.document.close();
  };

  return (
    <Modal
      title={`Invoice — ${order.orderId || ''}`}
      open={open}
      onCancel={onClose}
      footer={null}
      width={screens.xs ? '95%' : 800}
    >
      <div ref={contentRef} style={{ position: 'relative', overflow: 'hidden', padding: screens.xs ? 16 : 32, background: '#fff', borderRadius: 4 }}>
        {isPaid && (
          <div style={{
            position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%) rotate(-30deg)',
            fontSize: screens.xs ? 60 : 100, fontWeight: 900, color: 'rgba(255, 0, 0, 0.1)',
            pointerEvents: 'none', whiteSpace: 'nowrap', zIndex: 1,
            border: `6px solid rgba(255, 0, 0, 0.15)`, padding: '10px 40px', borderRadius: 8,
          }}>
            PAID
          </div>
        )}

        <div style={{ position: 'relative', zIndex: 2 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24, paddingBottom: 16, borderBottom: '2px solid #001529', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <div style={{ fontSize: 20, fontWeight: 700, color: '#001529' }}>Liaqat Engineering Workshop</div>
              <div style={{ fontSize: 11, color: '#888', lineHeight: 1.6 }}>Industrial Mechanical Fabrication & Repairs<br />Est. 1998</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 18, fontWeight: 700, color: '#001529' }}>INVOICE</div>
              <div style={{ fontSize: 11, color: '#666' }}><strong>Order ID:</strong> {order.orderId || '-'}</div>
              <div style={{ fontSize: 11, color: '#666' }}><strong>Date:</strong> {order.orderDate || '-'}</div>
            </div>
          </div>

          <div style={{ marginBottom: 20 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#001529', marginBottom: 8, paddingBottom: 4, borderBottom: '1px solid #eee', textTransform: 'uppercase', letterSpacing: 0.5 }}>Client Details</div>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <tbody>
                {[{ l: 'Client Name', v: order.clientName }, { l: 'Phone', v: order.clientPhone }, { l: 'Email', v: order.clientEmail }, { l: 'Address', v: order.clientAddress }].filter(i => i.v).map((i, idx) => (
                  <tr key={idx}><td style={{ padding: '6px 12px', border: '1px solid #e8e8e8', fontSize: 12, fontWeight: 600, color: '#555', background: '#fafafa', width: 120 }}>{i.l}</td><td style={{ padding: '6px 12px', border: '1px solid #e8e8e8', fontSize: 12 }}>{i.v}</td></tr>
                ))}
              </tbody>
            </table>
          </div>

          <div style={{ marginBottom: 20 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#001529', marginBottom: 8, paddingBottom: 4, borderBottom: '1px solid #eee', textTransform: 'uppercase', letterSpacing: 0.5 }}>Order Details</div>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <tbody>
                <tr><td style={{ padding: '6px 12px', border: '1px solid #e8e8e8', fontSize: 12, fontWeight: 600, color: '#555', background: '#fafafa', width: 120 }}>Order Name</td><td style={{ padding: '6px 12px', border: '1px solid #e8e8e8', fontSize: 12 }}>{order.title || '-'}</td></tr>
                {order.description && <tr><td style={{ padding: '6px 12px', border: '1px solid #e8e8e8', fontSize: 12, fontWeight: 600, color: '#555', background: '#fafafa' }}>Description</td><td style={{ padding: '6px 12px', border: '1px solid #e8e8e8', fontSize: 12 }}>{order.description}</td></tr>}
                <tr><td style={{ padding: '6px 12px', border: '1px solid #e8e8e8', fontSize: 12, fontWeight: 600, color: '#555', background: '#fafafa' }}>Deadline</td><td style={{ padding: '6px 12px', border: '1px solid #e8e8e8', fontSize: 12 }}>{order.deadline || '-'}</td></tr>
              </tbody>
            </table>
          </div>

          <div style={{ marginBottom: 20 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#001529', marginBottom: 8, paddingBottom: 4, borderBottom: '1px solid #eee', textTransform: 'uppercase', letterSpacing: 0.5 }}>Pricing</div>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <tbody>
                {order.adminPrice ? <tr><td style={{ padding: '6px 12px', border: '1px solid #e8e8e8', fontSize: 12, fontWeight: 600, color: '#555', background: '#fafafa', width: 120 }}>Admin Price</td><td style={{ padding: '6px 12px', border: '1px solid #e8e8e8', fontSize: 12 }}>Rs. {Number(order.adminPrice).toLocaleString()}</td></tr> : null}
                <tr><td style={{ padding: '6px 12px', border: '1px solid #e8e8e8', fontSize: 12, fontWeight: 600, color: '#555', background: '#fafafa' }}>Final Price</td><td style={{ padding: '6px 12px', border: '1px solid #e8e8e8', fontSize: 14, fontWeight: 700, color: '#52c41a' }}>Rs. {Number(order.finalPrice || 0).toLocaleString()}</td></tr>
              </tbody>
            </table>
            <div style={{ textAlign: 'right', fontSize: 16, fontWeight: 700, color: '#001529', marginTop: 8, paddingTop: 8, borderTop: '2px solid #001529' }}>
              Total: Rs. {Number(order.finalPrice || 0).toLocaleString()}/-
            </div>
          </div>

          <div style={{ marginBottom: 20 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#001529', marginBottom: 8, paddingBottom: 4, borderBottom: '1px solid #eee', textTransform: 'uppercase', letterSpacing: 0.5 }}>Status Timeline</div>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <tbody>
                {[{ l: 'Placed', v: order.orderDate }, { l: 'Confirmed', v: order.confirmDate }, { l: 'Paid', v: order.paidDate }, { l: 'Delivered', v: order.deliveredDate }].map((i, idx) => (
                  <tr key={idx}><td style={{ padding: '6px 12px', border: '1px solid #e8e8e8', fontSize: 12, fontWeight: 600, color: '#555', background: '#fafafa', width: 120 }}>{i.l}</td><td style={{ padding: '6px 12px', border: '1px solid #e8e8e8', fontSize: 12 }}>{i.v || '-'}</td></tr>
                ))}
              </tbody>
            </table>
          </div>

          {order.notes && (
            <div style={{ marginBottom: 20 }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: '#001529', marginBottom: 8, paddingBottom: 4, borderBottom: '1px solid #eee', textTransform: 'uppercase', letterSpacing: 0.5 }}>Notes</div>
              <Text style={{ fontSize: 12, color: '#555', lineHeight: 1.6 }}>{order.notes}</Text>
            </div>
          )}

          <div style={{ textAlign: 'center', fontSize: 10, color: '#bbb', marginTop: 16, paddingTop: 8, borderTop: '1px solid #eee' }}>
            Generated by Liaqat Engineering Management System
          </div>
        </div>
      </div>

      <div style={{ marginTop: 12, display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
        <Button icon={<PrinterOutlined />} onClick={printBill}>Print</Button>
      </div>
    </Modal>
  );
};

export default BillView;
