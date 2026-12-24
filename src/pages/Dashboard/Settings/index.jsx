import { useState, useEffect, useCallback } from 'react';
import { Row, Col, Typography, Card, Tag, Button, Table, Avatar, Modal, message, Space, Statistic, Spin, Tabs } from 'antd';
import { UserOutlined, LogoutOutlined, DeleteOutlined, GlobalOutlined, ReloadOutlined, EnvironmentOutlined, TeamOutlined, PoweroffOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/Auth';
import api from '@/config/api';
import { trackLocation, startHeartbeat, stopHeartbeat } from '@/utils/location';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const { Title, Text } = Typography;

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const roleColors = { Admin: 'red', Worker: 'cyan', Customer: 'green', Manager: 'orange', 'Super Admin': 'purple' };

const markerColors = { Admin: '#52c41a', Worker: '#ff4d4f', Customer: '#1677ff' };

const comboColors = {
  'Admin,Worker': '#fadb14',
  'Admin,Customer': '#13c2c2',
  'Worker,Customer': '#722ed1',
  'Admin,Worker,Customer': '#000000',
};

const createMarkerIcon = (color) => {
  return L.divIcon({
    className: '',
    iconSize: [28, 40],
    iconAnchor: [14, 40],
    popupAnchor: [0, -40],
    html: `<div style="position:relative;width:28px;height:40px;">
      <div style="width:28px;height:28px;border-radius:50%;background:${color};border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.3);"></div>
      <div style="width:0;height:0;border-left:8px solid transparent;border-right:8px solid transparent;border-top:12px solid ${color};position:absolute;bottom:0;left:6px;"></div>
    </div>`,
  });
};

// Module-level so render stays pure (react-hooks/purity): "seen in the last 5 minutes"
const isRecentlyActive = (loc) =>
  loc.isActive && loc.lastActive && Date.now() - new Date(loc.lastActive).getTime() < 5 * 60 * 1000;

const FitBounds = ({ locations }) => {
  const map = useMap();
  useEffect(() => {
    if (locations.length === 0) return;
    if (locations.length === 1) {
      map.setView([locations[0].lat, locations[0].lon], 10);
      return;
    }
    const bounds = L.latLngBounds(locations.map(l => [l.lat, l.lon]));
    map.fitBounds(bounds, { padding: [50, 50] });
  }, [locations, map]);
  return null;
};

const Settings = () => {
  const navigate = useNavigate();
  const { userData, handleLogout } = useAuth();
  const [locations, setLocations] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [deactivateLoading, setDeactivateLoading] = useState(false);
  const isAdmin = userData?.role === 'Admin';

  const fetchLocations = useCallback(async () => {
    try {
      const data = isAdmin
        ? await api.getAllUsersLocations('Admin,Worker,Customer')
        : await api.getAllUsersLocations('Admin,Worker,Customer');
      setLocations(Array.isArray(data) ? data : []);
    } catch {
      message.error('Failed to load locations');
    }
  }, [isAdmin]);

  const fetchAnalytics = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const data = await api.getAnalytics();
      setAnalytics(data);
    } catch { /* analytics are optional */ }
  }, [isAdmin]);

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await trackLocation(true);
      await fetchLocations();
      await fetchAnalytics();
      setLoading(false);
    };
    init();
    startHeartbeat(60000);
    const iv = setInterval(() => {
      fetchLocations();
      fetchAnalytics();
    }, 30000);
    return () => { clearInterval(iv); stopHeartbeat(); };
  }, [fetchLocations, fetchAnalytics]);

  const handleForceLogout = async (record) => {
    Modal.confirm({
      title: `Force logout ${record.name}?`,
      content: 'This will invalidate their session and mark them offline.',
      okText: 'Logout',
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          await api.forceLogout(record.uid);
          message.success(`${record.name} has been logged out`);
          fetchLocations();
        } catch {
          message.error('Failed to logout user');
        }
      },
    });
  };

  const handleDeleteUser = async (record) => {
    Modal.confirm({
      title: `Delete ${record.name}?`,
      content: 'This user will be moved to the recycle bin and can be restored later.',
      okText: 'Move to Bin',
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          const col = record.role === 'Customer' ? 'customers' : 'users';
          const userRes = await api.getUser(col, record.uid);
          await api.addToRecycleBin({
            originalCollection: col,
            originalId: userRes._id || record.uid,
            data: userRes,
            type: record.role === 'Customer' ? 'customer' : 'user',
            deletedByName: userData?.name,
            deletedByEmail: userData?.email,
          });
          await api.deleteLocation(record.uid);
          await api.deleteUser(col, record.uid);
          message.success(`${record.name} moved to recycle bin`);
          fetchLocations();
        } catch {
          message.error('Failed to delete');
        }
      },
    });
  };

  const handleSignOut = async () => {
    setDeactivateLoading(true);
    try {
      await api.deactivateLocation();
    } catch { /* best-effort: log out even if deactivation fails */ }
    handleLogout();
    navigate('/auth/login');
  };

  const validMapLocations = locations.filter(l => l.lat && l.lon && l.lat !== 0 && l.lon !== 0 && isRecentlyActive(l));

  const locationGroups = {};
  validMapLocations.forEach((loc) => {
    const key = `${loc.lat.toFixed(4)},${loc.lon.toFixed(4)}`;
    if (!locationGroups[key]) locationGroups[key] = { lat: loc.lat, lon: loc.lon, roles: new Set(), users: [] };
    locationGroups[key].roles.add(loc.role);
    locationGroups[key].users.push(loc);
  });

  const groupedLocations = Object.values(locationGroups).map((g) => {
    const roles = [...g.roles].sort();
    const key = roles.join(',');
    const color = comboColors[key] || (roles.length === 1 ? markerColors[roles[0]] : '#999');
    return { lat: g.lat, lon: g.lon, color, users: g.users, roles };
  });

  const columns = [
    {
      title: 'User',
      key: 'user',
      render: (_, r) => (
        <Space>
          <Avatar size={32} src={null} icon={<UserOutlined />} style={{ background: roleColors[r.role] || '#1677ff' }} />
          <div>
            <Text strong style={{ fontSize: 13 }}>{r.name}</Text>
            <div><Text type="secondary" style={{ fontSize: 11 }}>{r.email}</Text></div>
          </div>
        </Space>
      ),
    },
    { title: 'Role', dataIndex: 'role', key: 'role', render: (r) => <Tag color={roleColors[r]}>{r}</Tag> },
    { title: 'City', dataIndex: 'city', key: 'city', responsive: ['md'] },
    { title: 'Country', dataIndex: 'country', key: 'country', responsive: ['lg'] },
    { title: 'IP', dataIndex: 'ip', key: 'ip', responsive: ['md'] },
    {
      title: 'Status',
      key: 'status',
      render: (_, r) => {
        const isOnline = r.isActive && r.lastActive && (Date.now() - new Date(r.lastActive).getTime()) < 5 * 60 * 1000;
        return <Tag color={isOnline ? 'green' : 'default'}>{isOnline ? 'Online' : 'Offline'}</Tag>;
      },
    },
    ...(isAdmin ? [
      {
        title: 'Actions',
        key: 'actions',
        render: (_, r) => (
          <Space size={4}>
            <Button type="text" size="small" icon={<PoweroffOutlined style={{ color: '#faad14' }} />} onClick={() => handleForceLogout(r)} title="Force Logout" />
            <Button type="text" size="small" danger icon={<DeleteOutlined />} onClick={() => handleDeleteUser(r)} title="Delete" />
          </Space>
        ),
      },
    ] : []),
  ];

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}><Spin size="large" /></div>;

  return (
    <div style={{ padding: 24, maxWidth: 1400, width: '100%', margin: '0 auto', minHeight: '100vh' }}>
      <Row justify="space-between" align="middle" style={{ marginBottom: 20 }}>
        <Col>
          <Title level={3} style={{ margin: 0 }}>Settings</Title>
          <Text type="secondary">Manage your account and view active users worldwide</Text>
        </Col>
        <Col>
          <Space>
            <Button icon={<ReloadOutlined />} onClick={() => { fetchLocations(); fetchAnalytics(); }}>Refresh</Button>
            <Button icon={<LogoutOutlined />} danger onClick={handleSignOut} loading={deactivateLoading}>Sign Out</Button>
          </Space>
        </Col>
      </Row>

      <Tabs defaultActiveKey="general" items={[
        {
          key: 'general',
          label: <span><UserOutlined /> General</span>,
          children: (
            <Row gutter={[16, 16]}>
              <Col xs={24} md={12}>
                <Card title="Personal Profile" variant="borderless" style={{ borderRadius: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 16 }}>
                    <Avatar size={64} src={userData?.avatarUrl} icon={<UserOutlined />} style={{ background: '#1677ff' }} />
                    <div>
                      <Title level={4} style={{ margin: 0 }}>{userData?.name}</Title>
                      <Tag color={roleColors[userData?.role]}>{userData?.role}</Tag>
                    </div>
                  </div>
                  {[
                    { label: 'Email', value: userData?.email },
                    { label: 'Phone', value: userData?.phone || 'N/A' },
                    { label: 'Status', value: <Tag color="green">{userData?.status || 'Active'}</Tag> },
                  ].map((item, i) => (
                    <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid #f5f5f5' }}>
                      <Text type="secondary">{item.label}</Text>
                      <Text strong>{item.value}</Text>
                    </div>
                  ))}
                </Card>
              </Col>
              {isAdmin && analytics && (
                <Col xs={24} md={12}>
                  <Card title="Live Analytics" variant="borderless" style={{ borderRadius: 8 }}>
                    <Row gutter={[12, 12]}>
                      <Col xs={12}><Card size="small" style={{ borderRadius: 8, background: 'linear-gradient(135deg, #52c41a, #389e0d)' }}><Statistic title={<span style={{ color: 'rgba(255,255,255,0.8)', fontSize: 11 }}>Active Now</span>} value={analytics.activeNow} styles={{ content: { color: '#fff', fontSize: 22 } }} /></Card></Col>
                      <Col xs={12}><Card size="small" style={{ borderRadius: 8, background: 'linear-gradient(135deg, #1677ff, #0958d9)' }}><Statistic title={<span style={{ color: 'rgba(255,255,255,0.8)', fontSize: 11 }}>Total Users</span>} value={analytics.totalLocations} styles={{ content: { color: '#fff', fontSize: 22 } }} /></Card></Col>
                    </Row>
                    <div style={{ marginTop: 12 }}>
                      <Text strong style={{ fontSize: 12, display: 'block', marginBottom: 8 }}>By Country</Text>
                      {analytics.byCountry?.map((c, i) => (
                        <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: '1px solid #f5f5f5' }}>
                          <Text style={{ fontSize: 12 }}>{c._id}</Text>
                          <Tag>{c.count}</Tag>
                        </div>
                      ))}
                    </div>
                  </Card>
                </Col>
              )}
            </Row>
          ),
        },
        {
          key: 'map',
          label: <span><GlobalOutlined /> Business Map</span>,
          children: (
            <Row gutter={[16, 16]}>
              <Col span={24}>
                <Card title={<span><EnvironmentOutlined /> Business Spread — World Map</span>} variant="borderless" style={{ borderRadius: 8 }}
                  extra={<Text type="secondary" style={{ fontSize: 12 }}>{groupedLocations.length} locations ({validMapLocations.length} users)</Text>}>
                  <div style={{ height: 500, borderRadius: 8, overflow: 'hidden', border: '1px solid #e8e8e8' }}>
                    <MapContainer center={[20, 0]} zoom={2} style={{ height: '100%', width: '100%' }} scrollWheelZoom={true}>
                      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='&copy; OpenStreetMap' />
                      <FitBounds locations={groupedLocations} />
                      {groupedLocations.map((loc, i) => (
                          <Marker key={i} position={[loc.lat, loc.lon]} icon={createMarkerIcon(loc.color)}>
                            <Popup>
                              <div style={{ minWidth: 220 }}>
                                {loc.users.map((u, j) => {
                                  const isOnline = u.isActive && u.lastActive && (Date.now() - new Date(u.lastActive).getTime()) < 5 * 60 * 1000;
                                  const addr = [u.houseNumber, u.street, u.district, u.city].filter(Boolean).join(', ');
                                  return (
                                    <div key={j} style={{ padding: '4px 0', borderBottom: j < loc.users.length - 1 ? '1px solid #eee' : 'none' }}>
                                      <Text strong style={{ fontSize: 13 }}>{u.name}</Text><br />
                                      <Tag color={roleColors[u.role]} style={{ fontSize: 11, margin: '2px 0' }}>{u.role}</Tag>{' '}
                                      <Tag color={isOnline ? 'green' : 'default'} style={{ fontSize: 11 }}>{isOnline ? 'Online' : 'Offline'}</Tag>
                                      {u.accuracy > 0 && <Tag style={{ fontSize: 10, margin: '2px 0' }}>±{Math.round(u.accuracy)}m</Tag>}
                                      <div><Text type="secondary" style={{ fontSize: 11 }}>{addr || u.city}, {u.country}</Text></div>
                                      {u.displayName && <div><Text type="secondary" style={{ fontSize: 10, wordBreak: 'break-all' }}>{u.displayName}</Text></div>}
                                      <div><Text type="secondary" style={{ fontSize: 10 }}>{u.lat?.toFixed(6)}, {u.lon?.toFixed(6)}</Text></div>
                                    </div>
                                  );
                                })}
                              </div>
                            </Popup>
                          </Marker>
                      ))}
                    </MapContainer>
                  </div>
                  <div style={{ marginTop: 8, display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                    {Object.entries(markerColors).map(([role, color]) => (
                      <div key={role} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <div style={{ width: 14, height: 14, borderRadius: '50%', background: color, border: '2px solid #fff', boxShadow: '0 1px 3px rgba(0,0,0,0.2)' }} />
                        <Text style={{ fontSize: 12 }}>{role}</Text>
                      </div>
                    ))}
                    <div style={{ borderLeft: '1px solid #ddd', paddingLeft: 12, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                      {Object.entries(comboColors).map(([combo, color]) => (
                        <div key={combo} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <div style={{ width: 14, height: 14, borderRadius: '50%', background: color, border: '2px solid #fff', boxShadow: '0 1px 3px rgba(0,0,0,0.2)' }} />
                          <Text style={{ fontSize: 11 }}>{combo}</Text>
                        </div>
                      ))}
                    </div>
                  </div>
                </Card>
              </Col>
            </Row>
          ),
        },
        ...(isAdmin ? [{
          key: 'users',
          label: <span><TeamOutlined /> Active Users</span>,
          children: (
            <Row gutter={[16, 16]}>
              <Col span={24}>
                <Card title={<span><TeamOutlined /> All Users ({locations.length})</span>} variant="borderless" style={{ borderRadius: 8 }}
                  extra={<Button icon={<ReloadOutlined />} size="small" onClick={fetchLocations}>Refresh</Button>}>
                  <Table
                    columns={columns}
                    dataSource={locations.map(l => ({ ...l, key: l.uid }))}
                    pagination={{ pageSize: 10, showTotal: (t) => `${t} users` }}
                    scroll={{ x: 'max-content' }}
                    size="small"
                  />
                </Card>
              </Col>
            </Row>
          ),
        }] : []),
      ]} />
    </div>
  );
};

export default Settings;
