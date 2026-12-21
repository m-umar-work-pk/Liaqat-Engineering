import { useState, useEffect } from 'react';
import { Layout, Typography, Table, Button, Tag, Space, message, Modal, Input, Avatar, Card, Row, Col, Popconfirm } from 'antd';
import { DeleteOutlined, UndoOutlined, SearchOutlined, ClearOutlined, ClockCircleOutlined } from '@ant-design/icons';
import api from '@/config/api';
import { useAuth } from '@/context/Auth';

const { Content } = Layout;
const { Title, Text } = Typography;

const typeColors = {
  user: 'blue',
  customer: 'green',
  machine: 'orange',
  order: 'purple',
  project: 'cyan',
  conversation: 'red',
};

const typeLabels = {
  user: 'User',
  customer: 'Customer',
  machine: 'Machine',
  order: 'Order',
  project: 'Project',
  conversation: 'Conversation',
};

export const moveToRecycleBin = async (collectionName, docId, docData, type, deletedByName, deletedByEmail) => {
  try {
    const { messages, ...rest } = docData || {};
    let dataToSave;
    if (type === 'conversation' && messages) {
      dataToSave = { ...rest, messages, messageCount: messages.length };
    } else {
      dataToSave = { ...rest, messageCount: messages?.length || 0 };
    }

    if (type === 'conversation' && rest.participantData) {
      const adminRoles = ['Admin', 'Super Admin', 'Manager'];
      const participants = Object.values(rest.participantData);
      const customers = participants.filter(p => !adminRoles.includes(p.role));
      dataToSave.name = rest.isGroup ? rest.groupName : (customers.map(p => p.name).join(', ') || 'Unknown');

      const emails = customers.map(p => p.email).filter(Boolean);
      dataToSave.email = emails.join(', ') || '';
      dataToSave.participantCount = rest.participants?.length || 0;
    }

    await api.addToRecycleBin({
      originalCollection: collectionName,
      originalId: docId,
      data: dataToSave,
      type,
      deletedByName: deletedByName || 'system',
      deletedByEmail: deletedByEmail || '',
      deletedAt: new Date().toISOString(),
    });
    return true;
  } catch (err) {
    console.error('moveToRecycleBin error:', err);
    return false;
  }
};

const RecycleBin = () => {
  const { userData } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchText, setSearchText] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');

  useEffect(() => {
    let isMounted = true;

    const fetchItems = async () => {
      try {
        const data = await api.getRecycleBin();
        if (isMounted) {
          setItems(data.sort((a, b) => ((b.deletedAt || '') > (a.deletedAt || '') ? 1 : -1)));
          setLoading(false);
        }
      } catch {
        if (isMounted) setLoading(false);
      }
    };

    fetchItems();
    const interval = setInterval(fetchItems, 5000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  const handleRestore = async (item) => {
    try {
      await api.restoreFromRecycleBin(item.key);
      message.success('Restored successfully');
    } catch {
      message.error('Failed to restore');
    }
  };

  const handlePermanentDelete = async (item) => {
    try {
      await api.permanentDelete(item.key);
      message.success('Permanently deleted');
    } catch {
      message.error('Failed to delete');
    }
  };

  const handleClearAll = () => {
    Modal.confirm({
      title: 'Clear Recycle Bin?',
      content: 'All items will be permanently deleted. This cannot be undone.',
      okText: 'Clear All',
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          await api.clearRecycleBin();
          message.success('Recycle bin cleared');
        } catch {
          message.error('Failed to clear');
        }
      },
    });
  };

  const columns = [
    {
      title: 'Type',
      dataIndex: 'type',
      key: 'type',
      width: 120,
      render: (type) => <Tag color={typeColors[type] || 'default'}>{typeLabels[type] || type}</Tag>,
    },
    {
      title: 'Customer Name',
      key: 'name',
      width: 200,
      render: (_, record) => {
        const data = record.data || {};
        let displayName = data.name || data.title || data.groupName || data.orderId || 'Unknown';
        let avatarUrl = data.avatarUrl || null;
        if (record.type === 'conversation' && data.participantData) {
          const adminRoles = ['Admin', 'Super Admin', 'Manager'];
          const customers = Object.values(data.participantData).filter(p => !adminRoles.includes(p.role));
          displayName = data.isGroup ? data.groupName : (customers.map(p => p.name).join(', ') || 'Unknown');
          avatarUrl = customers[0]?.avatarUrl || null;
        }
        return (
          <Space>
            <Avatar size={32} src={avatarUrl} icon={null} style={{ background: typeColors[record.type] || '#d9d9d9' }}>
              {displayName[0]?.toUpperCase()}
            </Avatar>
            <div>
              <Text strong ellipsis style={{ maxWidth: 160, display: 'block' }}>{displayName}</Text>
              {record.type === 'conversation' && data.messageCount > 0 && (
                <Text type="secondary" style={{ fontSize: 11 }}>{data.messageCount} messages</Text>
              )}
            </div>
          </Space>
        );
      },
    },
    {
      title: 'Customer Email',
      key: 'email',
      width: 200,
      render: (_, record) => {
        const data = record.data || {};
        const displayEmail = data.email || '';
        return <Text type="secondary" ellipsis style={{ maxWidth: 180 }}>{displayEmail || '—'}</Text>;
      },
    },
    {
      title: 'Admin Name',
      key: 'deletedByName',
      width: 200,
      render: (_, record) => (
        <div>
          <Text strong style={{ fontSize: 13, display: 'block' }}>{record.deletedByName || 'system'}</Text>
          {record.deletedByEmail && <Text type="secondary" style={{ fontSize: 11 }}>{record.deletedByEmail}</Text>}
        </div>
      ),
    },
    {
      title: 'Deleted At',
      dataIndex: 'deletedAt',
      key: 'deletedAt',
      width: 160,
      render: (val) => {
        if (!val) return '—';
        const d = new Date(val);
        return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) + ' ' + d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
      },
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 140,
      fixed: 'right',
      render: (_, record) => (
        <Space>
          <Popconfirm title="Restore this item?" onConfirm={() => handleRestore(record)} okText="Restore">
            <Button type="text" icon={<UndoOutlined />} style={{ color: '#52c41a' }} />
          </Popconfirm>
          <Popconfirm title="Permanently delete?" onConfirm={() => handlePermanentDelete(record)} okText="Delete" okButtonProps={{ danger: true }}>
            <Button type="text" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const filteredItems = items.map(item => ({ ...item, key: item._id })).filter(item => {
    const data = item.data || {};
    const name = (data.name || data.title || data.groupName || data.orderId || '').toLowerCase();
    const email = (data.email || '').toLowerCase();
    const q = searchText.toLowerCase();
    const matchesSearch = !q || name.includes(q) || email.includes(q);
    const matchesType = typeFilter === 'All' || item.type === typeFilter;
    return matchesSearch && matchesType;
  });

  return (
    <Layout style={{ padding: 24, background: '#f0f2f5', minHeight: '100vh' }}>
      <Content style={{ maxWidth: 1400, width: '100%', margin: '0 auto' }}>
        <Row align="middle" justify="space-between" gutter={[16, 16]} style={{ marginBottom: 24 }}>
          <Col xs={24} sm={16}>
            <Space>
              <Avatar size={48} icon={<DeleteOutlined />} style={{ backgroundColor: '#ff4d4f' }} />
              <div>
                <Title level={3} style={{ margin: 0 }}>Recycle Bin</Title>
                <Text type="secondary">Restore or permanently delete removed items</Text>
              </div>
            </Space>
          </Col>
          <Col xs={24} sm={8} style={{ textAlign: 'right' }}>
            {items.length > 0 && (
              <Popconfirm title="Clear all items permanently?" onConfirm={handleClearAll} okText="Clear All" okButtonProps={{ danger: true }}>
                <Button danger icon={<ClearOutlined />}>Clear All</Button>
              </Popconfirm>
            )}
          </Col>
        </Row>

        <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
          <Col xs={12} sm={8}>
            <Card variant="borderless" style={{ borderRadius: 12, background: 'linear-gradient(135deg, #ff4d4f 0%, #cf1322 100%)' }}>
              <div style={{ color: '#fff' }}>
                <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 13 }}>Total Items</Text>
                <div style={{ fontSize: 28, fontWeight: 700, color: '#fff' }}>{items.length}</div>
              </div>
            </Card>
          </Col>
          {Object.entries(typeColors).map(([type, color]) => (
            <Col xs={12} sm={4} key={type}>
              <Card variant="borderless" style={{ borderRadius: 12, background: `${color}10`, border: `1px solid ${color}30` }}>
                <Text style={{ fontSize: 12, color }}>{typeLabels[type]}</Text>
                <div style={{ fontSize: 20, fontWeight: 700, color }}>{items.filter(i => i.type === type).length}</div>
              </Card>
            </Col>
          ))}
        </Row>

        <Card variant="borderless" style={{ marginBottom: 16, borderRadius: 12 }}>
          <Row gutter={[16, 16]} align="middle">
            <Col xs={24} md={14} lg={16}>
              <Input placeholder="Search by name or email..." prefix={<SearchOutlined />} value={searchText} onChange={(e) => setSearchText(e.target.value)} allowClear />
            </Col>
            <Col xs={24} md={10} lg={8}>
              <Input
                prefix={<ClockCircleOutlined style={{ color: '#bbb' }} />}
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                placeholder="Filter type"
                allowClear
                style={{ display: 'none' }}
              />
              <Space wrap>
                {['All', ...Object.keys(typeColors)].map(t => (
                  <Tag key={t} color={typeFilter === t ? typeColors[t] || 'blue' : undefined} style={{ cursor: 'pointer', padding: '4px 12px' }} onClick={() => setTypeFilter(t)}>
                    {t === 'All' ? 'All' : typeLabels[t]}
                  </Tag>
                ))}
              </Space>
            </Col>
          </Row>
        </Card>

        <Card variant="borderless" styles={{ body: { padding: 0 } }} style={{ borderRadius: 12, overflow: 'hidden' }}>
          <style>{'.ant-table-content::-webkit-scrollbar, .ant-table-body::-webkit-scrollbar { display: none; } .ant-table-content, .ant-table-body { scrollbar-width: none; }'}</style>
          <Table columns={columns} dataSource={filteredItems} loading={loading} pagination={{ pageSize: 10, showSizeChanger: true, showTotal: (total) => `${total} items` }} scroll={{ x: 'max-content' }} />
        </Card>
      </Content>
    </Layout>
  );
};

export default RecycleBin;
