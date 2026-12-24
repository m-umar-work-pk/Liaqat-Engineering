import { useState, useEffect } from 'react';
import { Typography, Row, Col, Table, Tag, Space, Button, Input, Select, Form, message, Modal, Avatar, Statistic, Card, Drawer, Divider } from 'antd';
import { UserOutlined, SearchOutlined, EditOutlined, DeleteOutlined, PlusOutlined, TeamOutlined, CustomerServiceOutlined, MailOutlined, PhoneOutlined, IdcardOutlined, SafetyCertificateOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import api from '@/config/api';
import { useAuth } from '@/context/Auth';
import { Grid } from 'antd';

const { Title, Text } = Typography;

const AllUsers = () => {
  const navigate = useNavigate();
  const { userData } = useAuth();
  const [form] = Form.useForm();
  const [passwordForm] = Form.useForm();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchText, setSearchText] = useState('');
  const [roleFilter, setRoleFilter] = useState('All');
  const [editDrawerOpen, setEditDrawerOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [passwordUser, setPasswordUser] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const screens = Grid.useBreakpoint();

  const isAdmin = userData?.role === 'Admin';

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const res = await api.getUsers();
        const list = Array.isArray(res) ? res : (res.users || res.data || []);
        const mapped = list.map(u => ({ key: u._id || u.id, ...u }));
        setUsers(mapped);
      } catch {
        message.error("Failed to fetch users.");
      } finally {
        setLoading(false);
      }
    };
    fetchUsers();
    const interval = setInterval(fetchUsers, 10000);
    return () => clearInterval(interval);
  }, []);

  const showEditDrawer = (record) => {
    setEditingUser(record);
    setEditDrawerOpen(true);
    form.setFieldsValue({
      ...record,
      salary: record.salary || 0,
    });
  };

  const handleEditSave = async () => {
    try {
      const values = await form.validateFields();
      await api.updateUser('users', editingUser.key, {
        name: values.name,
        email: values.email,
        phone: values.phone,
        cnic: values.cnic,
        address: values.address,
        role: values.role,
        status: values.status,
        salary: values.salary || 0,
        startDate: values.startDate?.format?.('DD-MMM-YYYY') || values.startDate || null,
        endDate: values.endDate?.format?.('DD-MMM-YYYY') || values.endDate || null,
        leaveStart: values.leaveStart?.format?.('DD-MMM-YYYY') || values.leaveStart || null,
        leaveEnd: values.leaveEnd?.format?.('DD-MMM-YYYY') || values.leaveEnd || null,
      });
      message.success("User updated successfully.");
      setEditDrawerOpen(false);
      setEditingUser(null);
    } catch {
      message.error("Update failed.");
    }
  };

  const showPasswordModal = (record) => {
    setPasswordUser(record);
    setPasswordModalOpen(true);
    passwordForm.resetFields();
  };

  const handlePasswordChange = async () => {
    try {
      const values = await passwordForm.validateFields();
      if (values.newPassword !== values.confirmPassword) {
        return message.error("Passwords do not match");
      }
      await api.updateUser('users', passwordUser.key, {
        password: values.newPassword,
      });
      message.success("Password updated successfully.");
      setPasswordModalOpen(false);
      setPasswordUser(null);
    } catch {
      message.error("Failed to update password.");
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.addToRecycleBin({
        originalCollection: 'users',
        originalId: deleteTarget.key,
        data: deleteTarget,
        type: 'user',
        deletedByName: userData?.name,
        deletedByEmail: userData?.email,
      });
      await api.deleteUser('users', deleteTarget.key);
      setUsers(prev => prev.filter(u => u.key !== deleteTarget.key));
      message.success(`"${deleteTarget.name}" moved to recycle bin.`);
    } catch {
      message.error('Failed to delete');
    } finally {
      setDeleteTarget(null);
    }
  };

  const roleColors = { Admin: 'red', Worker: 'cyan', Customer: 'green' };
  const statusColors = { Active: 'green', Leave: 'orange', Resigned: 'volcano' };

  const columns = [
    {
      title: 'Profile',
      key: 'avatar',
      width: 60,
      render: (_, r) => <Avatar size={38} src={r.avatarUrl} icon={<UserOutlined />} style={{ background: r.avatarUrl ? undefined : '#001529' }} />
    },
    { title: 'Name', dataIndex: 'name', key: 'name', width: 150, ellipsis: true },
    { title: 'Email', dataIndex: 'email', key: 'email', width: 180, ellipsis: true, responsive: ['md'] },
    { title: 'Phone', dataIndex: 'phone', key: 'phone', width: 120, responsive: ['lg'] },
    { title: 'Role', dataIndex: 'role', key: 'role', width: 90, render: (r) => <Tag color={roleColors[r]}>{r}</Tag> },
    { title: 'Status', dataIndex: 'status', key: 'status', width: 90, render: (s) => <Tag color={statusColors[s] || 'default'}>{s}</Tag> },
    ...(isAdmin ? [
      { title: 'Salary', dataIndex: 'salary', key: 'salary', width: 110, render: (v, r) => (r.role === 'Admin' || r.role === 'Customer') ? '—' : <Text strong style={{ color: '#52c41a' }}>Rs. {Number(v || 0).toLocaleString()}</Text> },
      {
        title: '', key: 'actions', width: 80, fixed: 'right',
        render: (_, r) => (
          <Space size={4}>
            <Button type="text" size="small" icon={<EditOutlined style={{ color: '#1890ff' }} />} onClick={() => showEditDrawer(r)} />
            <Button type="text" size="small" icon={<SafetyCertificateOutlined style={{ color: '#faad14' }} />} onClick={() => showPasswordModal(r)} title="Change Password" />
            <Button type="text" size="small" danger icon={<DeleteOutlined />} onClick={() => setDeleteTarget(r)} />
          </Space>
        )
      }
    ] : []),
  ];

  const filteredUsers = users.filter(user => {
    const q = searchText.toLowerCase();
    return (
      (user.name?.toLowerCase().includes(q) || user.email?.toLowerCase().includes(q) || user.cnic?.includes(q) || user.phone?.includes(q)) &&
      (roleFilter === 'All' || user.role === roleFilter)
    );
  });

  const stats = {
    total: users.length,
    workers: users.filter(u => u.role === 'Worker').length,
    admins: users.filter(u => u.role === 'Admin').length,
  };

  return (
    <div style={{ padding: screens.xs ? 12 : 24, maxWidth: 1400, width: '100%', margin: '0 auto', minHeight: '100vh' }}>
      <Row justify="space-between" align="middle" gutter={[12, 12]} style={{ marginBottom: 20 }}>
        <Col xs={24} sm={12}>
          <Title level={screens.xs ? 4 : 3} style={{ margin: 0 }}>All Users</Title>
          <Text type="secondary" style={{ fontSize: 12 }}>Manage users, roles, and salaries</Text>
        </Col>
        <Col xs={24} sm={12} style={{ textAlign: screens.xs ? 'left' : 'right' }}>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/dashboard/users/add')}>Add User</Button>
        </Col>
      </Row>

      <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
        <Col xs={12} sm={8}>
          <Card size="small" style={{ borderRadius: 8, background: 'linear-gradient(135deg, #1677ff, #0958d9)' }}>
            <Statistic title={<span style={{ color: 'rgba(255,255,255,0.8)', fontSize: 11 }}>Total</span>} value={stats.total} styles={{ content: { color: '#fff', fontSize: 22 } }} prefix={<TeamOutlined />} />
          </Card>
        </Col>
        <Col xs={12} sm={8}>
          <Card size="small" style={{ borderRadius: 8, background: 'linear-gradient(135deg, #52c41a, #389e0d)' }}>
            <Statistic title={<span style={{ color: 'rgba(255,255,255,0.8)', fontSize: 11 }}>Workers</span>} value={stats.workers} styles={{ content: { color: '#fff', fontSize: 22 } }} prefix={<CustomerServiceOutlined />} />
          </Card>
        </Col>
        <Col xs={12} sm={8}>
          <Card size="small" style={{ borderRadius: 8, background: 'linear-gradient(135deg, #ff4d4f, #cf1322)' }}>
            <Statistic title={<span style={{ color: 'rgba(255,255,255,0.8)', fontSize: 11 }}>Admins</span>} value={stats.admins} styles={{ content: { color: '#fff', fontSize: 22 } }} prefix={<SafetyCertificateOutlined />} />
          </Card>
        </Col>
      </Row>

      <Card size="small" style={{ marginBottom: 12, borderRadius: 8 }}>
        <Row gutter={[12, 12]} align="middle">
          <Col xs={24} md={12}>
            <Input placeholder="Search name, email, CNIC, phone..." prefix={<SearchOutlined />} value={searchText} onChange={(e) => setSearchText(e.target.value)} allowClear />
          </Col>
          <Col xs={24} md={8}>
            <Select value={roleFilter} onChange={setRoleFilter} style={{ width: '100%' }}
              options={[{ value: 'All', label: 'All Roles' }, { value: 'Admin', label: 'Admin' }, { value: 'Worker', label: 'Worker' }]} />
          </Col>
        </Row>
      </Card>

      {screens.xs ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {filteredUsers.map(user => (
            <Card key={user.key} size="small" style={{ borderRadius: 8 }}
              extra={<Space size={4}>
                {isAdmin && <Button type="text" size="small" icon={<EditOutlined />} onClick={() => showEditDrawer(user)} />}
                {isAdmin && <Button type="text" size="small" icon={<SafetyCertificateOutlined style={{ color: '#faad14' }} />} onClick={() => showPasswordModal(user)} />}
                {isAdmin && <Button type="text" size="small" danger icon={<DeleteOutlined />} onClick={() => setDeleteTarget(user)} />}
              </Space>}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Avatar size={40} src={user.avatarUrl} icon={<UserOutlined />} style={{ background: user.avatarUrl ? undefined : '#001529' }} />
                <div style={{ flex: 1 }}>
                  <Text strong>{user.name}</Text>
                  <div style={{ fontSize: 12, color: '#999' }}>{user.email}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <Tag color={roleColors[user.role]} style={{ fontSize: 10 }}>{user.role}</Tag>
                  <Tag color={statusColors[user.status] || 'default'} style={{ fontSize: 10 }}>{user.status}</Tag>
                  {user.salary > 0 && user.role !== 'Admin' && user.role !== 'Customer' && <div style={{ fontSize: 11, color: '#52c41a' }}>Rs. {Number(user.salary).toLocaleString()}</div>}
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card size="small" style={{ borderRadius: 8 }} styles={{ body: { padding: 0 } }}>
          <Table columns={columns} dataSource={filteredUsers} loading={loading} rowKey="key"
            pagination={{ pageSize: 10, showTotal: (t) => `${t} users` }} scroll={{ x: 'max-content' }} />
        </Card>
      )}

      {/* Edit Drawer */}
      <Drawer title={`Edit User — ${editingUser?.name || ''}`} open={editDrawerOpen} onClose={() => { setEditDrawerOpen(false); setEditingUser(null); }}
        size={screens.xs ? 'default' : 480} styles={{ body: { paddingBottom: 24 } }}>
        <Form form={form} layout="vertical" onFinish={handleEditSave}>
          <Row gutter={12}>
            <Col xs={24} sm={12}><Form.Item name="name" label="Name" rules={[{ required: true }]}><Input prefix={<UserOutlined />} /></Form.Item></Col>
            <Col xs={24} sm={12}><Form.Item name="email" label="Email" rules={[{ required: true }]}><Input prefix={<MailOutlined />} /></Form.Item></Col>
          </Row>
          <Row gutter={12}>
            <Col xs={24} sm={12}><Form.Item name="phone" label="Phone"><Input prefix={<PhoneOutlined />} /></Form.Item></Col>
            <Col xs={24} sm={12}><Form.Item name="cnic" label="CNIC"><Input prefix={<IdcardOutlined />} maxLength={15} /></Form.Item></Col>
          </Row>
          <Row gutter={12}>
            <Col xs={24} sm={12}><Form.Item name="role" label="Role" rules={[{ required: true }]}><Select options={[{ value: 'Admin', label: 'Admin' }, { value: 'Worker', label: 'Worker' }, { value: 'Customer', label: 'Customer' }]} /></Form.Item></Col>
            <Col xs={24} sm={12}><Form.Item name="status" label="Status"><Select options={[{ value: 'Active', label: 'Active' }, { value: 'Leave', label: 'Leave' }, { value: 'Resigned', label: 'Resigned' }]} /></Form.Item></Col>
          </Row>
          <Form.Item name="salary" label="Salary (PKR)"><Input prefix="Rs." min={0} type="number" /></Form.Item>
          <Form.Item name="address" label="Address"><Input.TextArea rows={2} /></Form.Item>
          <Divider />
          <Button type="primary" htmlType="submit" block>Save Changes</Button>
        </Form>
      </Drawer>

      {/* Password Modal */}
      <Modal title={`Change Password — ${passwordUser?.name || ''}`} open={passwordModalOpen} onOk={handlePasswordChange}
        onCancel={() => { setPasswordModalOpen(false); setPasswordUser(null); }} okText="Update Password">
        <Form form={passwordForm} layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item name="newPassword" label="New Password" rules={[{ required: true, min: 6, message: 'Min 6 characters' }]}>
            <Input.Password placeholder="Enter new password" />
          </Form.Item>
          <Form.Item name="confirmPassword" label="Confirm Password" dependencies={['newPassword']}
            rules={[{ required: true }, ({ getFieldValue }) => ({ validator(_, value) {
              if (!value || getFieldValue('newPassword') === value) return Promise.resolve();
              return Promise.reject(new Error('Passwords do not match'));
            }})]}>
            <Input.Password placeholder="Confirm new password" />
          </Form.Item>
        </Form>
      </Modal>

      {/* Delete Modal */}
      <Modal title="Confirm Deletion" open={!!deleteTarget} onOk={confirmDelete} onCancel={() => setDeleteTarget(null)}
        okButtonProps={{ danger: true }} okText="Delete">
        <p>Delete <strong>{deleteTarget?.name}</strong> permanently?</p>
      </Modal>
    </div>
  );
};

export default AllUsers;
