import { useState } from 'react';
import { Button, Input, Card, Form, Select, InputNumber, DatePicker, Row, Col, message, Upload, Typography, Divider } from 'antd';
import { UploadOutlined, LoadingOutlined, UserOutlined, MailOutlined, LockOutlined, PhoneOutlined, IdcardOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/Auth';
import api from '@/config/api';

const { Title, Text } = Typography;

export default function AddUser() {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState('');
  const navigate = useNavigate();
  const { userData } = useAuth();

  if (userData && userData.role !== 'Admin') {
    message.error('Unauthorized');
    navigate('/dashboard', { replace: true });
    return null;
  }

  const formatPhone = (v) => {
    const d = v.replace(/\D/g, '').slice(0, 11);
    return d.length <= 4 ? d : d.slice(0, 4) + '-' + d.slice(4);
  };

  const formatCNIC = (v) => {
    const d = v.replace(/\D/g, '').slice(0, 13);
    if (d.length <= 5) return d;
    if (d.length <= 12) return d.slice(0, 5) + '-' + d.slice(5);
    return d.slice(0, 5) + '-' + d.slice(5, 12) + '-' + d.slice(12);
  };

  const handleUpload = async (file) => {
    try {
      setUploading(true);
      const result = await api.uploadFile(file, 'avatars');
      setAvatarUrl(result.url);
      message.success("Profile picture uploaded!");
    } catch (e) {
      message.error(`Upload failed: ${e.message}`);
    } finally {
      setUploading(false);
    }
  };

  const onFinish = async (values) => {
    if (values.password !== values.confirmPassword) return message.error("Passwords do not match");
    setLoading(true);
    try {
      const registerData = {
        name: values.name,
        email: values.email,
        password: values.password,
        role: values.role,
        cnic: values.cnic,
        phone: values.phone,
        address: values.address,
        avatarUrl: avatarUrl || null,
        status: values.status || 'Active',
        salary: values.salary || 0,
        startDate: values.startDate?.format('DD-MMM-YYYY') || null,
        endDate: values.endDate?.format('DD-MMM-YYYY') || null,
        leaveStart: values.leaveStart?.format('DD-MMM-YYYY') || null,
        leaveEnd: values.leaveEnd?.format('DD-MMM-YYYY') || null,
      };

      await api.register(registerData);

      if (values.role === 'Customer') {
        await api.createCustomer({ name: values.name, cnic: values.cnic, phone: values.phone, address: values.address, email: values.email, type: values.custType || 'Local' });
      }

      message.success("User registered successfully!");
      navigate("/dashboard/users/all");
    } catch (e) {
      message.error(e.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 800, margin: '0 auto', padding: '16px', minHeight: '100vh' }}>
      <div style={{ marginBottom: 20 }}>
        <Title level={3} style={{ margin: 0, fontSize: 'clamp(18px, 3vw, 24px)' }}>Add New User</Title>
        <Text type="secondary" style={{ fontSize: 'clamp(12px, 1.5vw, 14px)' }}>Register a new user account</Text>
      </div>

      <Card styles={{ body: { padding: 'clamp(16px, 3vw, 32px) clamp(12px, 2vw, 24px)' } }} style={{ borderRadius: 10, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
        <Form form={form} layout="vertical" onFinish={onFinish} initialValues={{ status: 'Active' }}>
          <div style={{ textAlign: 'center', marginBottom: 24 }}>
            <Upload beforeUpload={(file) => { handleUpload(file); return false; }} showUploadList={false} accept="image/*">
              {avatarUrl ? (
                <div style={{ width: 90, height: 90, borderRadius: '50%', overflow: 'hidden', margin: '0 auto', border: '2px solid gray', cursor: 'pointer' }}>
                  <img src={avatarUrl} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt="profile" />
                </div>
              ) : (
                <Button icon={uploading ? <LoadingOutlined /> : <UploadOutlined />}>
                  {uploading ? "Uploading..." : "Upload Photo"}
                </Button>
              )}
            </Upload>
          </div>

          <Divider style={{ margin: '0 0 16px' }}>Personal Information</Divider>

          <Row gutter={[12, 0]}>
            <Col xs={24} sm={12}>
              <Form.Item name="name" label="Full Name" rules={[{ required: true, message: 'Name is required' }]}>
                <Input prefix={<UserOutlined />} placeholder="Enter full name" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="email" label="Email" rules={[{ required: true, type: 'email', message: 'Valid email required' }]}>
                <Input prefix={<MailOutlined />} placeholder="user@example.com" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={[12, 0]}>
            <Col xs={24} sm={12}>
              <Form.Item name="password" label="Password" rules={[{ required: true, min: 6, message: 'Min 6 characters' }]}>
                <Input.Password prefix={<LockOutlined />} placeholder="Enter password" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="confirmPassword" label="Confirm Password" rules={[{ required: true }, ({ getFieldValue }) => ({ validator(_, value) {
                if (!value || getFieldValue('password') === value) return Promise.resolve();
                return Promise.reject(new Error('Passwords do not match'));
              }})]}>
                <Input.Password prefix={<LockOutlined />} placeholder="Confirm password" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={[12, 0]}>
            <Col xs={24} sm={12}>
              <Form.Item name="phone" label="Phone">
                <Input prefix={<PhoneOutlined />} placeholder="0329-1234567" onChange={(e) => form.setFieldsValue({ phone: formatPhone(e.target.value) })} maxLength={12} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="cnic" label="CNIC" rules={[{ required: true, message: 'CNIC is required' }]}>
                <Input prefix={<IdcardOutlined />} placeholder="33102-8687279-9" onChange={(e) => form.setFieldsValue({ cnic: formatCNIC(e.target.value) })} maxLength={15} />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item name="address" label="Address">
            <Input.TextArea rows={2} placeholder="Full address" />
          </Form.Item>

          <Divider style={{ margin: '0 0 16px' }}>Account Details</Divider>

          <Row gutter={[12, 0]}>
            <Col xs={24} sm={12}>
              <Form.Item name="role" label="Role" rules={[{ required: true, message: 'Role is required' }]}>
                <Select options={[{ value: 'Admin', label: 'Admin' }, { value: 'Worker', label: 'Worker' }, { value: 'Customer', label: 'Customer' }]} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="status" label="Status">
                <Select options={[{ value: 'Active', label: 'Active' }, { value: 'Leave', label: 'Leave' }, { value: 'Resigned', label: 'Resigned' }]} />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item noStyle dependencies={['role', 'status']}>
            {({ getFieldValue }) => {
              const role = getFieldValue('role');
              const status = getFieldValue('status');
              if (role === 'Customer') {
                return <Form.Item name="custType" label="Customer Type"><Select options={[{ value: 'Regular', label: 'Regular' }, { value: 'Local', label: 'Local' }, { value: 'Official', label: 'Official' }]} /></Form.Item>;
              }
              if (role === 'Worker') {
                return (
                  <>
                    <Row gutter={[12, 0]}>
                      <Col xs={24} sm={12}>
                        <Form.Item name="salary" label="Salary (PKR)">
                          <InputNumber style={{ width: '100%' }} min={0} prefix="Rs." placeholder="0" />
                        </Form.Item>
                      </Col>
                      {status === 'Active' && <Col xs={24} sm={12}><Form.Item name="startDate" label="Start Date"><DatePicker format="DD-MMM-YYYY" style={{ width: '100%' }} /></Form.Item></Col>}
                    </Row>
                    {status === 'Leave' && (
                      <Row gutter={[12, 0]}>
                        <Col xs={24} sm={12}><Form.Item name="leaveStart" label="Leave Start"><DatePicker format="DD-MMM-YYYY" style={{ width: '100%' }} /></Form.Item></Col>
                        <Col xs={24} sm={12}><Form.Item name="leaveEnd" label="Leave End"><DatePicker format="DD-MMM-YYYY" style={{ width: '100%' }} /></Form.Item></Col>
                      </Row>
                    )}
                    {status === 'Resigned' && (
                      <Row gutter={[12, 0]}>
                        <Col xs={24} sm={12}><Form.Item name="endDate" label="Last Date"><DatePicker format="DD-MMM-YYYY" style={{ width: '100%' }} /></Form.Item></Col>
                      </Row>
                    )}
                  </>
                );
              }
              return null;
            }}
          </Form.Item>

          <Row gutter={[12, 0]}>
            <Col xs={12}><Button onClick={() => navigate('/dashboard/users/all')} block>Cancel</Button></Col>
            <Col xs={12}><Button type="primary" htmlType="submit" loading={loading} block>Register User</Button></Col>
          </Row>
        </Form>
      </Card>
    </div>
  );
}
