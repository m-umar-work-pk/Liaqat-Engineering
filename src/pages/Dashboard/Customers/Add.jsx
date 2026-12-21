import { useState } from "react";
import {
  Card,
  Form,
  Input,
  Button,
  Select,
  message,
  Row,
  Col,
  Upload,
  Typography,
  Divider,
} from "antd";
import {
  UploadOutlined,
  LoadingOutlined,
  UserOutlined,
  IdcardOutlined,
  PhoneOutlined,
  MailOutlined,
  LockOutlined,
} from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import api from "@/config/api";

const { Title, Text } = Typography;

const AddCustomer = () => {
  const [loading, setLoading] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState("");
  const [form] = Form.useForm();
  const navigate = useNavigate();

  const handleAvatarUpload = async (file) => {
    try {
      setUploadingImage(true);
      const result = await api.uploadFile(file, "avatars");
      setAvatarUrl(result.url);
      message.success("Profile picture uploaded!");
    } catch (error) {
      message.error(`Upload failed: ${error.message}`);
    } finally {
      setUploadingImage(false);
    }
  };

  const formatCNIC = (value) => {
    let v = value.replace(/\D/g, "");
    if (v.length > 13) v = v.substring(0, 13);
    if (v.length > 12)
      return (
        v.substring(0, 5) + "-" + v.substring(5, 12) + "-" + v.substring(12, 13)
      );
    if (v.length > 5) return v.substring(0, 5) + "-" + v.substring(5, v.length);
    return v;
  };

  const formatPhone = (value) => {
    let v = value.replace(/\D/g, "");
    if (v.length > 11) v = v.substring(0, 11);
    if (v.length > 4) return v.substring(0, 4) + "-" + v.substring(4, 11);
    return v;
  };

  const onFinish = async (values) => {
    try {
      setLoading(true);

      await api.createCustomer({
        name: values.name,
        cnic: values.cnic,
        phone: values.phone,
        address: values.address,
        type: values.type || "Local",
        email: values.email || "",
        password: values.password,
        avatarUrl: avatarUrl || null,
        createdAt: new Date().toISOString(),
      });

      message.success("Customer added successfully");
      form.resetFields();
      setAvatarUrl("");
      navigate("/dashboard/customers/all");
    } catch (error) {
      message.error(error?.response?.data?.message || error.message || "Failed to add customer");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: "20px", maxWidth: 700, margin: "0 auto", minHeight: "100vh" }}>
      <div style={{ marginBottom: 24 }}>
        <Title level={4} style={{ margin: 0 }}>Add New Customer</Title>
        <Text type="secondary">Fill in the customer details below</Text>
      </div>

      <Card
        styles={{ body: { padding: "32px 24px" } }}
        style={{ borderRadius: 10, boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
      >
        <Form form={form} layout="vertical" onFinish={onFinish} initialValues={{ type: "Local" }}>
          {/* Avatar */}
          <div style={{ textAlign: "center", marginBottom: 32 }}>
            <Upload
              beforeUpload={(file) => {
                handleAvatarUpload(file);
                return false;
              }}
              showUploadList={false}
              accept="image/*"
            >
              {avatarUrl ? (
                <div
                  style={{
                    width: 100,
                    height: 100,
                    borderRadius: "50%",
                    overflow: "hidden",
                    margin: "0 auto",
                    border: "2px solid gray",
                    cursor: "pointer",
                  }}
                >
                  <img
                    src={avatarUrl}
                    alt="avatar"
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  />
                </div>
              ) : (
                <Button icon={uploadingImage ? <LoadingOutlined /> : <UploadOutlined />}>
                  {uploadingImage ? "Uploading..." : "Upload Photo"}
                </Button>
              )}
            </Upload>
          </div>

          <Divider style={{ margin: "0 0 24px" }} />

          {/* Personal Info */}
          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Form.Item
                name="name"
                label="Customer Name"
                rules={[{ required: true, message: "Name is required" }]}
              >
                <Input prefix={<UserOutlined />} placeholder="Enter full name" size="large" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="type" label="Customer Type">
                <Select
                  size="large"
                  options={[
                    { value: "Regular", label: "Regular" },
                    { value: "Local", label: "Local" },
                    { value: "Official", label: "Official" },
                  ]}
                />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Form.Item
                name="cnic"
                label="CNIC"
                rules={[
                  { required: true, message: "CNIC is required" },
                  { len: 15, message: "CNIC must be 15 characters (XXXXX-XXXXXXX-X)" },
                ]}
              >
                <Input
                  prefix={<IdcardOutlined />}
                  placeholder="33102-8687279-9"
                  maxLength={15}
                  size="large"
                  onChange={(e) => form.setFieldsValue({ cnic: formatCNIC(e.target.value) })}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item
                name="phone"
                label="Phone Number"
                rules={[
                  { required: true, message: "Phone is required" },
                  { len: 12, message: "Phone must be 12 digits (XXXX-XXXXXXX)" },
                ]}
              >
                <Input
                  prefix={<PhoneOutlined />}
                  placeholder="0329-02505056"
                  maxLength={12}
                  size="large"
                  onChange={(e) => form.setFieldsValue({ phone: formatPhone(e.target.value) })}
                />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item name="address" label="Full Address" rules={[{ required: true, message: "Address is required" }]}>
            <Input.TextArea placeholder="Enter full address" rows={3} size="large" />
          </Form.Item>

          <Divider style={{ margin: "0 0 24px" }} />

          <Form.Item name="email" label="Email Address">
            <Input prefix={<MailOutlined />} placeholder="customer@example.com (Optional)" size="large" />
          </Form.Item>

          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Form.Item
                name="password"
                label="Password"
                rules={[
                  { required: true, message: "Password is required" },
                  { min: 6, message: "Password must be at least 6 characters" },
                ]}
              >
                <Input.Password prefix={<LockOutlined />} placeholder="Enter password" size="large" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item
                name="confirmPassword"
                label="Confirm Password"
                dependencies={["password"]}
                rules={[
                  { required: true, message: "Please confirm password" },
                  ({ getFieldValue }) => ({
                    validator(_, value) {
                      if (!value || getFieldValue("password") === value) return Promise.resolve();
                      return Promise.reject(new Error("Passwords do not match"));
                    },
                  }),
                ]}
              >
                <Input.Password prefix={<LockOutlined />} placeholder="Confirm password" size="large" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={12} style={{ marginTop: 8 }}>
            <Col flex="auto">
              <Button size="large" onClick={() => navigate("/dashboard/customers/all")} block>
                Cancel
              </Button>
            </Col>
            <Col flex="auto">
              <Button type="primary" htmlType="submit" loading={loading} size="large" block>
                Save Customer
              </Button>
            </Col>
          </Row>
        </Form>
      </Card>
    </div>
  );
};

export default AddCustomer;
