import { useEffect, useState, useRef } from 'react';
import { Card, Row, Col, Typography, Button, Descriptions, Tag, Space, Spin, Modal, message, Grid } from 'antd';
import { useParams, useNavigate } from 'react-router-dom';
import api from '@/config/api';

import { useAuth } from '@/context/Auth';
import { ArrowLeftOutlined, DownloadOutlined, PrinterOutlined, LeftOutlined, RightOutlined, DeleteOutlined, EditOutlined, PauseCircleOutlined, PlayCircleOutlined } from '@ant-design/icons';
import jsPDF from 'jspdf';
import { moveToRecycleBin } from '@/pages/Dashboard/RecycleBin/moveToRecycleBin';

const { Title, Text } = Typography;

const getMachineImages = (machine) => {
  if (machine.imageUrls?.length) return machine.imageUrls;
  if (machine.images?.length) return machine.images;
  if (machine.imageUrl) return [machine.imageUrl];
  return [];
};

const loadImage = (url) => {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'Anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        canvas.getContext('2d').drawImage(img, 0, 0);
        resolve({ dataUrl: canvas.toDataURL('image/jpeg', 0.8), width: img.width, height: img.height });
      } catch { resolve(null); }
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
};

const Detail = () => {
  const { machineId } = useParams();
  const navigate = useNavigate();
  const contentRef = useRef(null);
  const [machine, setMachine] = useState(null);
  const [loading, setLoading] = useState(true);
  const [imageIndex, setImageIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const screens = Grid.useBreakpoint();
  const imgHeight = screens.xs ? 200 : 300;
  const btnSize = screens.xs ? 'middle' : 'large';

  useEffect(() => {
    if (!machineId) return;
    const fetch = async () => {
      try {
        const data = await api.getMachine(machineId);
        if (data) setMachine({ id: machineId, ...data });
        else setMachine(null);
      } catch {
        setMachine(null);
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, [machineId]);

  useEffect(() => {
    if (!autoPlay || !machine) return;
    const imgs = getMachineImages(machine);
    if (imgs.length < 2) return;
    const id = setInterval(() => {
      setImageIndex(i => (i + 1) % imgs.length);
    }, 3000);
    return () => clearInterval(id);
  }, [autoPlay, machine]);

  const images = machine
    ? (getMachineImages(machine))
    : [];

  const generatePDF = async () => {
    if (!machine) return;
    const doc = new jsPDF('p', 'mm', 'a4');
    const pw = doc.internal.pageSize.getWidth();
    const ph = doc.internal.pageSize.getHeight();
    const m = 15;
    const cw = pw - 2 * m;

    const footer = () => {
      const fy = ph - 10;
      doc.setDrawColor(200);
      doc.setLineWidth(0.3);
      doc.line(m, fy, pw - m, fy);
      doc.setFontSize(8);
      doc.text('Liaqat Engineering Management System', m, fy + 5);
      doc.text(`Page ${doc.getCurrentPageInfo().pageNumber}`, pw - m, fy + 5, { align: 'right' });
    };

    doc.setFontSize(22);
    doc.setTextColor(0, 21, 41);
    doc.text('Machine Specification Sheet', pw / 2, 20, { align: 'center' });
    doc.setFontSize(13);
    doc.setTextColor(80);
    doc.text('Liaqat Engineering Workshop', pw / 2, 29, { align: 'center' });
    doc.text(`Date: ${new Date().toLocaleDateString('en-GB')}`, pw / 2, 36, { align: 'center' });

    doc.setDrawColor(0, 21, 41);
    doc.setLineWidth(0.8);
    doc.line(m, 40, pw - m, 40);

    doc.setFontSize(18);
    doc.setTextColor(0, 21, 41);
    doc.text(machine.name, m, 53);

    let y = 62;
    if (images.length > 0) {
      const img = await loadImage(images[0]);
      if (img) {
        const { dataUrl, width, height } = img;
        const ratio = width / height;
        let w = 70;
        let h = 70 / ratio;
        if (h > 50) { h = 50; w = 50 * ratio; }
        doc.addImage(dataUrl, 'JPEG', m, y, w, h);
        y += h + 8;
      }
    }

    y = Math.max(y, 62);
    const tableTop = y;
    const rowH = 7;
    const col1X = m;
    const col2X = m + 50;
    const colW = cw - 50;

    const fields = ['category', 'brand', 'model', 'power', 'speed', 'weight', 'year', 'status', 'description'];
    const labels = ['Category', 'Brand', 'Model', 'Power', 'Speed', 'Weight', 'Year', 'Status', 'Description'];

    doc.setFontSize(10);
    let rowY = tableTop;
    fields.forEach((f, i) => {
      if (!machine[f]) return;
      if (rowY > ph - 25) { footer(); doc.addPage(); rowY = 20; }
      const fill = i % 2 === 0 ? '#f5f5f5' : '#ffffff';
      doc.setFillColor(fill === '#f5f5f5' ? 245 : 255, fill === '#f5f5f5' ? 245 : 255, fill === '#f5f5f5' ? 245 : 255);
      doc.rect(col1X, rowY - 5, cw, rowH, 'F');
      doc.setDrawColor(220);
      doc.rect(col1X, rowY - 5, cw, rowH, 'S');
      doc.setTextColor(0);
      doc.setFont(undefined, 'bold');
      doc.text(labels[i], col1X + 3, rowY);
      doc.setFont(undefined, 'normal');

      const lines = doc.splitTextToSize(String(machine[f]), colW - 6);
      doc.text(lines, col2X + 3, rowY);
      const usedH = Math.max(lines.length * 4.5, rowH);
      rowY += usedH;
    });

    rowY += 4;
    for (let i = 0; i < images.length; i++) {
      if (rowY > ph - 35) { footer(); doc.addPage(); rowY = 20; }
      if (i === 0 && images.length > 0) { rowY += 2; continue; }
      doc.setFontSize(13);
      doc.setTextColor(0, 21, 41);
      doc.text(`Image ${i + 1} of ${images.length}`, pw / 2, rowY, { align: 'center' });
      rowY += 7;
      const img = await loadImage(images[i]);
      if (img) {
        const { dataUrl, width, height } = img;
        const ratio = width / height;
        let w = cw * 0.7;
        let h = w / ratio;
        if (h > 120) { h = 120; w = 120 * ratio; }
        if (w > cw) { w = cw; h = cw / ratio; }
        const x = m + (cw - w) / 2;
        doc.addImage(dataUrl, 'JPEG', x, rowY, w, h);
        rowY += h + 6;
      }
    }

    rowY = Math.max(rowY, ph - 30);
    if (rowY > ph - 25) { footer(); doc.addPage(); rowY = 20; }
    footer();

    doc.save(`${machine.name.replace(/\s+/g, '_')}_Details.pdf`);
  };

  const handlePrint = () => {
    const imgs = getMachineImages(machine);
    const pw = window.open('', '_blank');
    pw.document.write(`
      <html>
        <head>
          <title>${machine.name} - Print</title>
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body { font-family: 'Segoe UI', 'Helvetica Neue', Arial, sans-serif; padding: 30px; max-width: 1200px; margin: 0 auto; color: #222; background: #fff; }
            .sheet { border: 2px solid #001529; border-radius: 10px; padding: 36px; background: #fff; box-shadow: 0 4px 24px rgba(0,0,0,0.06); }
            .header { text-align: center; margin-bottom: 24px; padding-bottom: 16px; border-bottom: 2px solid #001529; }
            .header h1 { color: #001529; font-size: 26px; letter-spacing: 0.5px; margin-bottom: 4px; }
            .header .sub { color: #666; font-size: 13px; }
            .header .sub span { display: inline-block; margin: 0 10px; }
            .machine-name { font-size: 20px; font-weight: 700; color: #001529; margin-bottom: 16px; padding: 10px 16px; background: #f0f4f8; border-radius: 6px; border-left: 4px solid #001529; }
            table { width: 100%; border-collapse: collapse; margin-bottom: 24px; }
            tr:nth-child(even) td { background: #f9f9f9; }
            td { padding: 8px 14px; border: 1px solid #ddd; font-size: 13px; vertical-align: top; }
            td:first-child { font-weight: 600; width: 160px; background: #f0f4f8; color: #333; }
            .section-title { font-size: 16px; font-weight: 700; color: #001529; margin: 24px 0 12px; padding-bottom: 6px; border-bottom: 1px solid #ddd; }
            .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 16px; margin-bottom: 20px; }
            .card { border: 1px solid #ddd; border-radius: 8px; overflow: hidden; page-break-inside: avoid; box-shadow: 0 1px 4px rgba(0,0,0,0.04); }
            .card img { width: 100%; height: 200px; object-fit: cover; display: block; }
            .card .cap { padding: 8px; text-align: center; font-size: 12px; color: #555; background: #fafafa; border-top: 1px solid #eee; }
            .footer { text-align: center; font-size: 10px; color: #999; margin-top: 24px; padding-top: 12px; border-top: 1px solid #ddd; }
            .no-print { display: inline-block; margin-bottom: 20px; padding: 10px 24px; font-size: 14px; font-weight: 600; color: #fff; background: #001529; border: none; border-radius: 6px; cursor: pointer; }
            .no-print:hover { background: #003366; }
            @media (max-width: 600px) { body { padding: 12px; } .sheet { padding: 16px; } .header h1 { font-size: 20px; } .grid { grid-template-columns: 1fr; } .card img { height: 180px; } td:first-child { width: 110px; } }
            @media print { .no-print { display: none; } body { padding: 0; } .sheet { border: none; border-radius: 0; box-shadow: none; padding: 20px; } }
          </style>
        </head>
        <body>
          <button class="no-print" onclick="window.print()">Print</button>
          <div class="sheet">
            <div class="header">
              <h1>Machine Specification Sheet</h1>
              <div class="sub">Liaqat Engineering Workshop <span>|</span> ${new Date().toLocaleDateString('en-GB', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</div>
            </div>
            <div class="machine-name">${machine.name}</div>
            <table>
              ${machine.category ? `<tr><td>Category</td><td>${machine.category}</td></tr>` : ''}
              ${machine.brand ? `<tr><td>Brand</td><td>${machine.brand}</td></tr>` : ''}
              ${machine.model ? `<tr><td>Model</td><td>${machine.model}</td></tr>` : ''}
              ${machine.power ? `<tr><td>Power</td><td>${machine.power}</td></tr>` : ''}
              ${machine.speed ? `<tr><td>Speed</td><td>${machine.speed}</td></tr>` : ''}
              ${machine.weight ? `<tr><td>Weight</td><td>${machine.weight}</td></tr>` : ''}
              ${machine.year ? `<tr><td>Year</td><td>${machine.year}</td></tr>` : ''}
              ${machine.status ? `<tr><td>Status</td><td>${machine.status}</td></tr>` : ''}
              ${machine.description ? `<tr><td>Description</td><td style="line-height:1.6">${machine.description}</td></tr>` : ''}
            </table>
            ${imgs.length > 0 ? `<div class="section-title">Machine Images (${imgs.length})</div><div class="grid">${imgs.map((url, i) => `<div class="card"><img src="${url}" alt="Image ${i + 1}" /><div class="cap">Image ${i + 1} of ${imgs.length}</div></div>`).join('')}</div>` : ''}
            <div class="footer">Generated by Liaqat Engineering Management System</div>
          </div>
        </body>
      </html>
    `);
    pw.document.close();
  };

  const { userData } = useAuth();
  const isAdmin = userData?.role === 'Admin';

  const handleDelete = () => {
    Modal.confirm({
      title: `Delete "${machine.name}"?`,
      content: 'This will permanently delete this machine and all its images.',
      okText: 'Delete',
      okType: 'danger',
      cancelText: 'Cancel',
      onOk: async () => {
        try {
          await moveToRecycleBin('machines', machineId, machine, 'machine', userData?.name || 'admin', userData?.email || 'admin');
          await api.deleteMachine(machineId);
          message.success(`"${machine.name}" moved to recycle bin`);
          navigate('/dashboard/machines');
        } catch {
          message.error('Failed to delete machine');
        }
      },
    });
  };

  if (loading) return <div className="d-flex justify-content-center p-5"><Spin size="large" /></div>;

  if (!machine) {
    return (
      <div style={{ padding: 50, textAlign: 'center' }}>
        <Title level={3}>Machine not found</Title>
        <Button type="primary" onClick={() => navigate('/dashboard/machines')}>Back to Machines</Button>
      </div>
    );
  }

  const statusColor = machine.status === 'Operational' ? 'green' : machine.status === 'Maintenance' ? 'orange' : 'red';

  return (
    <div style={{ padding: screens.xs ? 12 : 24, maxWidth: '1200px', width: '100%', margin: '0 auto', minHeight: '100vh' }} ref={contentRef}>

      <div style={{ marginBottom: 20, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <Button type="text" icon={<ArrowLeftOutlined />} onClick={() => navigate('/dashboard/machines')} size={btnSize}>
          Back
        </Button>
        <div style={{ fontSize: screens.xs ? 18 : 24, fontWeight: 700, color: '#001529', flex: 1 }}>
          {machine.name}
        </div>
        <Space wrap size={8}>
          <Button type="primary" icon={<DownloadOutlined />} size={btnSize} onClick={generatePDF}>
            PDF
          </Button>
          <Button icon={<PrinterOutlined />} size={btnSize} onClick={handlePrint}>
            Print
          </Button>
          {isAdmin && (
            <>
              <Button icon={<EditOutlined />} size={btnSize} onClick={() => navigate('/dashboard/machines/edit/' + machineId)}>
                Edit
              </Button>
              <Button danger icon={<DeleteOutlined />} size={btnSize} onClick={handleDelete}>
                Delete
              </Button>
            </>
          )}
        </Space>
      </div>

      <Row gutter={[20, 20]}>
        <Col xs={24} md={10}>
          <Card styles={{ body: { padding: screens.xs ? 12 : 16 } }}>
            <div style={{ width: '100%', height: imgHeight, borderRadius: 6, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f5f5f5' }}>
              <img
                alt={machine.name}
                src={images[imageIndex] || 'https://placehold.co/400x350?text=No+Image'}
                style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                onError={(e) => { e.target.src = 'https://placehold.co/400x350?text=No+Image'; }}
              />
            </div>
            {images.length > 1 && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 10 }}>
                <Button size="small" icon={<LeftOutlined />} disabled={imageIndex === 0}
                  onClick={() => setImageIndex(i => i - 1)} />
                <Button size="small" type="text" icon={autoPlay ? <PauseCircleOutlined /> : <PlayCircleOutlined />}
                  onClick={() => setAutoPlay(p => !p)} style={{ fontSize: 18 }} />
                <Text style={{ fontSize: 13, color: '#555' }}>{imageIndex + 1} / {images.length}</Text>
                <Button size="small" icon={<RightOutlined />} disabled={imageIndex === images.length - 1}
                  onClick={() => setImageIndex(i => i + 1)} />
              </div>
            )}
            {images.length > 1 && (
              <Row gutter={[6, 6]} style={{ marginTop: 10 }} justify="center">
                {images.map((url, i) => (
                  <Col key={i}>
                    <img src={url} onClick={() => setImageIndex(i)}
                      style={{ width: 44, height: 44, objectFit: 'cover', borderRadius: 6, cursor: 'pointer', border: i === imageIndex ? '2px solid #1677ff' : '2px solid #e8e8e8', transition: 'border-color 0.2s' }}
                      onError={(e) => { e.target.style.display = 'none'; }} />
                  </Col>
                ))}
              </Row>
            )}
          </Card>
        </Col>

        <Col xs={24} md={14}>
          <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
            <Card title="Details" styles={{ header: { fontWeight: 700, fontSize: 15, borderBottom: '2px solid #001529' }, body: { padding: screens.xs ? 12 : 16 } }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: screens.xs ? 10 : 14 }}>
                {machine.status && <Tag color={statusColor} style={{ fontSize: 12, padding: '2px 10px', borderRadius: 4 }}>{machine.status}</Tag>}
                {machine.category && <Tag style={{ fontSize: 12, padding: '2px 10px', borderRadius: 4 }}>{machine.category}</Tag>}
                {machine.year && <Tag style={{ fontSize: 12, padding: '2px 10px', borderRadius: 4 }}>{machine.year}</Tag>}
              </div>
              <Descriptions column={{ xs: 1, sm: 2 }} size="small" styles={{ label: { fontWeight: 600 } }}>
                {machine.brand && <Descriptions.Item label="Brand">{machine.brand}</Descriptions.Item>}
                {machine.model && <Descriptions.Item label="Model">{machine.model}</Descriptions.Item>}
                {machine.power && <Descriptions.Item label="Power">{machine.power}</Descriptions.Item>}
                {machine.speed && <Descriptions.Item label="Speed">{machine.speed}</Descriptions.Item>}
                {machine.weight && <Descriptions.Item label="Weight">{machine.weight}</Descriptions.Item>}
              </Descriptions>
            </Card>

            {machine.description && (
              <Card title="Description" styles={{ header: { fontWeight: 700, fontSize: 15, borderBottom: '2px solid #001529' }, body: { padding: screens.xs ? 12 : 16 } }}>
                <Text style={{ fontSize: 14, lineHeight: 1.7, color: '#333' }}>{machine.description}</Text>
              </Card>
            )}
          </Space>
        </Col>
      </Row>
    </div>
  );
};

export default Detail;
