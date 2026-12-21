import { useState, useEffect } from "react";
import { Card, Form, Input, Button, Select, message, Row, Col, Spin, Upload, Typography, Divider } from "antd";
import { UploadOutlined, LoadingOutlined, LockOutlined } from "@ant-design/icons";
import { useNavigate, useParams } from "react-router-dom";
import api from '@/config/api';

const { Text } = Typography;

const EditCustomer = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState('');
  const [form] = Form.useForm();
  const navigate = useNavigate();
  const { id } = useParams();

  const handleAvatarUpload = async (file) => {
    try {
      setUploadingImage(true);
      const result = await api.uploadFile(file, 'avatars');
      setAvatarUrl(result.url);
      message.success('Profile picture uploaded!');
    } catch (error) {
      message.error(`Upload failed: ${error.message}`);
    } finally {
      setUploadingImage(false);
    }
  };

  useEffect(() => {
    const fetchCustomer = async () => {
      try {
        const customers = await api.getCustomers();
        const customer = customers.find(c => c._id === id);
        if (customer) {
          form.setFieldsValue(customer);
          if (customer.avatarUrl) setAvatarUrl(customer.avatarUrl);
        } else {
          message.error("Customer not found");
          navigate("/dashboard/customers/all");
        }
      } catch {
        message.error("Failed to load customer");
      } finally {
        setLoading(false);
      }
    };
    fetchCustomer();
  }, [id, form, navigate]);

  const onFinish = async (values) => {
    try {
      setSaving(true);
      const updateData = { ...values, avatarUrl: avatarUrl || null };
      if (values.password) {
        updateData.password = values.password;
      }
      delete updateData.confirmPassword;
      delete updateData.plainPassword;
      await api.updateCustomer(id, updateData);
      message.success("Customer updated successfully");
      navigate("/dashboard/customers/all");
    } catch (error) {
      message.error(error.message || "Failed to update customer");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 50 }}><Spin size="large" /></div>;

  return (
    <Row justify="center" style={{ minHeight: '100vh' }}>
      <Col xs={24} md={14} lg={10}>
        <Card title="Edit Customer">
          <Form form={form} layout="vertical" onFinish={onFinish}>
            <div style={{ textAlign: "center", marginBottom: "20px" }}>
              <Upload beforeUpload={(file) => { handleAvatarUpload(file); return false; }} showUploadList={false}>
                {avatarUrl ? (
                  <div style={{ width: "100px", height: "100px", borderRadius: "50%", overflow: "hidden", margin: "0 auto", border: "2px solid #d9d9d9", cursor: "pointer" }}>
                    <img src={avatarUrl} style={{ width: "100%", height: "100%", objectFit: "cover" }} alt="profile" />
                  </div>
                ) : (
                  <Button icon={uploadingImage ? <LoadingOutlined /> : <UploadOutlined />}>
                    {uploadingImage ? "Uploading..." : "Upload Photo"}
                  </Button>
                )}
              </Upload>
            </div>
            <Form.Item name="name" label="Customer Name" rules={[{ required: true }]}>
              <Input />
            </Form.Item>
            <Form.Item name="email" label="Email" rules={[{ type: 'email' }]}>
              <Input />
            </Form.Item>
            <Form.Item name="phone" label="Phone No">
              <Input />
            </Form.Item>
            <Form.Item name="cnic" label="CNIC">
              <Input />
            </Form.Item>
            <Form.Item name="address" label="Address">
              <Input.TextArea rows={3} />
            </Form.Item>
            <Form.Item name="type" label="Customer Type">
              <Select options={[{ value: 'Local', label: 'Local' }, { value: 'Regular', label: 'Regular' }, { value: 'Official', label: 'Official' }]} />
            </Form.Item>
            <Form.Item name="status" label="Status">
              <Select options={[{ value: 'Active', label: 'Active' }, { value: 'Inactive', label: 'Inactive' }]} />
            </Form.Item>

            <Divider style={{ margin: '12px 0' }} />
            <Text type="secondary" style={{ fontSize: 13, display: 'block', marginBottom: 12 }}>
              Leave password blank to keep current password
            </Text>

            <Row gutter={16}>
              <Col xs={24} sm={12}>
                <Form.Item
                  name="password"
                  label="New Password"
                  rules={[
                    { min: 6, message: "Password must be at least 6 characters" },
                  ]}
                >
                  <Input.Password prefix={<LockOutlined />} placeholder="Enter new password" />
                </Form.Item>
              </Col>
              <Col xs={24} sm={12}>
                <Form.Item
                  name="confirmPassword"
                  label="Confirm Password"
                  dependencies={["password"]}
                  rules={[
                    ({ getFieldValue }) => ({
                      validator(_, value) {
                        if (!value || !getFieldValue("password")) return Promise.resolve();
                        if (getFieldValue("password") === value) return Promise.resolve();
                        return Promise.reject(new Error("Passwords do not match"));
                      },
                    }),
                  ]}
                >
                  <Input.Password prefix={<LockOutlined />} placeholder="Confirm new password" />
                </Form.Item>
              </Col>
            </Row>

            <Button type="primary" htmlType="submit" loading={saving} block>Save Changes</Button>
          </Form>
        </Card>
      </Col>
    </Row>
  );
};

export default EditCustomer;
