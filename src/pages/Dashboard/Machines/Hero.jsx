import { useEffect, useState } from 'react';
import { Card, Row, Col, Typography, Input, Spin, Button, message, Modal, Descriptions, Tag, Space, Grid } from 'antd';
import api from '@/config/api';

import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/Auth';
import { SearchOutlined, ToolOutlined, PlusOutlined, DeleteOutlined, DownloadOutlined, PrinterOutlined, CloseOutlined, LeftOutlined, RightOutlined, PauseCircleOutlined, PlayCircleOutlined } from '@ant-design/icons';
import jsPDF from 'jspdf';
import { moveToRecycleBin } from '@/pages/Dashboard/RecycleBin/moveToRecycleBin';

const { Title, Text } = Typography;

const getMachineImages = (machine) => {
  if (machine.imageUrls?.length) return machine.imageUrls;
  if (machine.images?.length) return machine.images;
  if (machine.imageUrl) return [machine.imageUrl];
  return [];
};

const CardImageDots = ({ machine, tick }) => {
  const imgs = getMachineImages(machine);
  if (imgs.length <= 1) return null;
  return (
    <div style={{ display: 'flex', justifyContent: 'center', gap: 4, padding: '6px 0', background: 'rgba(0,0,0,0.03)' }}>
      {imgs.map((_, i) => (
        <div key={i} style={{ width: 6, height: 6, borderRadius: '50%', background: tick % imgs.length === i ? '#1677ff' : '#d9d9d9', transition: 'background 0.3s' }} />
      ))}
    </div>
  );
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

const Hero = () => {
  const navigate = useNavigate();
  const { userData } = useAuth();
  const isAdmin = userData?.role === 'Admin';
  const [machines, setMachines] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedMachine, setSelectedMachine] = useState(null);
  const [imageIndex, setImageIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const [tick, setTick] = useState(0);
  const screens = Grid.useBreakpoint();
  const imgHeight = screens.xs ? 200 : 300;
  const btnSize = screens.xs ? 'middle' : 'large';
  const cardImgH = screens.xs ? 180 : 200;

  useEffect(() => {
    let isMounted = true;
    const fetchMachines = async () => {
      try {
        const data = await api.getMachines();
        if (isMounted) setMachines((data || []).map(m => ({ id: m._id || m.id, ...m })));
      } catch {
        if (isMounted) setMachines([]);
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    fetchMachines();
    const interval = setInterval(fetchMachines, 10000);
    return () => { isMounted = false; clearInterval(interval); };
  }, []);

  useEffect(() => {
    if (machines.length === 0) return;
    const id = setInterval(() => setTick(t => t + 1), 4000);
    return () => clearInterval(id);
  }, [machines.length]);

  useEffect(() => {
    if (!autoPlay || !selectedMachine) return;
    const imgs = selectedMachine.imageUrls?.length ? selectedMachine.imageUrls : selectedMachine.imageUrl ? [selectedMachine.imageUrl] : [];
    if (imgs.length < 2) return;
    const id = setInterval(() => {
      setImageIndex(i => (i + 1) % imgs.length);
    }, 3000);
    return () => clearInterval(id);
  }, [autoPlay, selectedMachine]);

  const images = selectedMachine
    ? (selectedMachine.imageUrls?.length ? selectedMachine.imageUrls : selectedMachine.imageUrl ? [selectedMachine.imageUrl] : [])
    : [];

  const handleDelete = async (machine) => {
    try {
      await moveToRecycleBin('machines', machine.id, machine, 'machine', userData?.name || 'admin', userData?.email || 'admin');
      await api.deleteMachine(machine.id);
      setMachines(prev => prev.filter(m => m.id !== machine.id));
      message.success(`"${machine.name}" moved to recycle bin`);
    } catch {
      message.error('Failed to delete machine');
    }
  };

  const generatePDF = async (machine) => {
    if (!machine) return;
    const imgs = getMachineImages(machine);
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
    if (imgs.length > 0) {
      const img = await loadImage(imgs[0]);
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
    for (let i = 0; i < imgs.length; i++) {
      if (rowY > ph - 35) { footer(); doc.addPage(); rowY = 20; }
      if (i === 0 && imgs.length > 0) { rowY += 2; continue; }
      doc.setFontSize(13);
      doc.setTextColor(0, 21, 41);
      doc.text(`Image ${i + 1} of ${imgs.length}`, pw / 2, rowY, { align: 'center' });
      rowY += 7;
      const img = await loadImage(imgs[i]);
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

  const handlePrint = (machine) => {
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

  const filtered = machines.filter(m =>
    m.name?.toLowerCase().includes(search.toLowerCase())
  );

  const statusColor = (status) => {
    if (status === 'Operational') return 'green';
    if (status === 'Maintenance') return 'orange';
    return 'red';
  };

  const getCardImage = (machine) => {
    const imgs = getMachineImages(machine);
    if (imgs.length === 0) return 'https://placehold.co/300x200?text=No+Image';
    const idx = imgs.length > 1 ? tick % imgs.length : 0;
    return imgs[idx];
  };

  return (
    <div style={{ padding: screens.xs ? 12 : 24, maxWidth: '1400px', width: '100%', margin: '0 auto', minHeight: '100vh' }}>
      <Row justify="space-between" align="middle" style={{ marginBottom: 24 }}>
        <Col>
          <Title level={3} style={{ margin: 0 }}>
            <ToolOutlined />  Workshop Machines
          </Title>
          <Text type="secondary">Click on a machine image to view details</Text>
        </Col>
        <Col xs={24} sm={12} md={8} lg={6} style={{ display: 'flex', gap: 8 }}>
          <Input
            placeholder="Search machines..."
            prefix={<SearchOutlined />}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            size={btnSize}
          />
          {isAdmin && (
            <Button
              type="primary"
              icon={<PlusOutlined />}
              size={btnSize}
              onClick={() => navigate('/dashboard/machines/add')}
            >
              Add
            </Button>
          )}
        </Col>
      </Row>

      {loading ? (
        <div className="d-flex justify-content-center p-5"><Spin size="large" /></div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 60 }}>
          <Title level={4} type="secondary">No machines found</Title>
          {isAdmin && (
            <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/dashboard/machines/add')}>
              Add the first machine
            </Button>
          )}
        </div>
      ) : (
        <Row gutter={[16, 16]}>
              {filtered.map((machine) => (
            <Col xs={24} sm={12} md={8} lg={6} key={machine.id}>
              <Card
                hoverable
                style={{ height: '100%' }}
                cover={
                  <div onClick={() => {
                    const imgs = getMachineImages(machine);
                    const idx = imgs.length > 1 ? tick % imgs.length : 0;
                    setSelectedMachine(machine); setImageIndex(idx);
                  }} style={{ cursor: 'pointer', overflow: 'hidden' }}>
                    <img
                      alt={machine.name}
                      src={getCardImage(machine)}
                      style={{ height: cardImgH, objectFit: 'cover', transition: 'transform 0.3s' }}
                      onMouseEnter={(e) => e.target.style.transform = 'scale(1.08)'}
                      onMouseLeave={(e) => e.target.style.transform = 'scale(1)'}
                      onError={(e) => {
                        e.target.src = 'https://placehold.co/300x200?text=No+Image';
                      }}
                    />
                    <CardImageDots machine={machine} tick={tick} />
                  </div>
                }
                actions={isAdmin ? [
                  <DeleteOutlined key="delete" onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(machine);
                  }} />
                ] : undefined}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <Text strong ellipsis style={{ fontSize: screens.xs ? 14 : 15 }}>{machine.name}</Text>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                    {machine.category && <Tag>{machine.category}</Tag>}
                    {machine.status && <Tag color={statusColor(machine.status)}>{machine.status}</Tag>}
                  </div>
                  {(machine.brand || machine.model) && (
                    <Text type="secondary" style={{ fontSize: 12 }} ellipsis>
                      {[machine.brand, machine.model].filter(Boolean).join(' | ')}
                    </Text>
                  )}
                  {(machine.power || machine.speed || machine.weight) && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '2px 10px', fontSize: 12, color: '#888' }}>
                      {machine.power && <span>{machine.power}</span>}
                      {machine.speed && <span>{machine.speed}</span>}
                      {machine.weight && <span>{machine.weight}</span>}
                    </div>
                  )}
                </div>
              </Card>
            </Col>
          ))}
        </Row>
      )}

      <Modal
        title={null}
        open={!!selectedMachine}
        onCancel={() => { setSelectedMachine(null); setImageIndex(0); setAutoPlay(true); }}
        footer={null}
        centered
        width={screens.xs ? '95%' : 800}
        closeIcon={<CloseOutlined />}
        styles={{ body: { padding: screens.xs ? 12 : 20 } }}
      >
        {selectedMachine && (
          <Row gutter={[20, 20]}>
            <Col xs={24} md={10}>
              <Card styles={{ body: { padding: 0 } }}>
                <div style={{ width: '100%', height: imgHeight, borderRadius: 6, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f5f5f5' }}>
                  <img
                    alt={selectedMachine.name}
                    src={images[imageIndex] || 'https://placehold.co/400x350?text=No+Image'}
                    style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                    onError={(e) => { e.target.src = 'https://placehold.co/400x350?text=No+Image'; }}
                  />
                </div>
                {images.length > 1 && (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '8px 0 0' }}>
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
                  <Row gutter={[6, 6]} style={{ padding: '8px 0 0' }} justify="center">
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
                <Card title="Details" styles={{ header: { fontWeight: 700, fontSize: 15, borderBottom: '2px solid #001529' }, body: { padding: 12 } }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
                    {selectedMachine.status && <Tag color={statusColor(selectedMachine.status)} style={{ fontSize: 12, padding: '2px 10px', borderRadius: 4 }}>{selectedMachine.status}</Tag>}
                    {selectedMachine.category && <Tag style={{ fontSize: 12, padding: '2px 10px', borderRadius: 4 }}>{selectedMachine.category}</Tag>}
                    {selectedMachine.year && <Tag style={{ fontSize: 12, padding: '2px 10px', borderRadius: 4 }}>{selectedMachine.year}</Tag>}
                  </div>
                  <Descriptions column={1} size="small" styles={{ label: { fontWeight: 600 } }}>
                    {selectedMachine.brand && <Descriptions.Item label="Brand">{selectedMachine.brand}</Descriptions.Item>}
                    {selectedMachine.model && <Descriptions.Item label="Model">{selectedMachine.model}</Descriptions.Item>}
                    {selectedMachine.power && <Descriptions.Item label="Power">{selectedMachine.power}</Descriptions.Item>}
                    {selectedMachine.speed && <Descriptions.Item label="Speed">{selectedMachine.speed}</Descriptions.Item>}
                    {selectedMachine.weight && <Descriptions.Item label="Weight">{selectedMachine.weight}</Descriptions.Item>}
                  </Descriptions>
                </Card>

                {selectedMachine.description && (
                  <Card title="Description" styles={{ header: { fontWeight: 700, fontSize: 15, borderBottom: '2px solid #001529' }, body: { padding: 12 } }}>
                    <Text style={{ fontSize: 14, lineHeight: 1.7, color: '#333' }}>{selectedMachine.description}</Text>
                  </Card>
                )}

                <Space wrap>
                  <Button type="primary" icon={<DownloadOutlined />} size={btnSize} onClick={() => generatePDF(selectedMachine)}>
                    PDF
                  </Button>
                  <Button icon={<PrinterOutlined />} size={btnSize} onClick={() => handlePrint(selectedMachine)}>
                    Print
                  </Button>
                </Space>
              </Space>
            </Col>
          </Row>
        )}
      </Modal>
    </div>
  );
};

export default Hero;
