import { useState } from 'react';
import { Button, Form, Input, Typography, Upload, Progress, Select, message } from 'antd';
import { UploadOutlined, LoadingOutlined } from '@ant-design/icons';
import { useAuth } from '@/context/Auth';
import { useNavigate, Link } from 'react-router-dom';
import api from '@/config/api';

const { Title } = Typography;

export default function Register() {
    const [isProcessing, setIsProcessing] = useState(false);
    const [uploadingImage, setUploadingImage] = useState(false);
    const [avatarUrl, setAvatarUrl] = useState('');
    const [passwordStrength, setPasswordStrength] = useState(0);
    const [form] = Form.useForm();
    const navigate = useNavigate();
    const { handleRegister } = useAuth();
    const selectedRole = Form.useWatch('role', form);

    const formatCNIC = (value) => {
        let v = value.replace(/\D/g, '');
        if (v.length > 13) v = v.substring(0, 13);
        if (v.length > 12) return v.substring(0, 5) + '-' + v.substring(5, 12) + '-' + v.substring(12, 13);
        if (v.length > 5) return v.substring(0, 5) + '-' + v.substring(5, v.length);
        return v;
    };

    const formatPhone = (value) => {
        let v = value.replace(/\D/g, '');
        if (v.length > 11) v = v.substring(0, 11);
        if (v.length > 4) return v.substring(0, 4) + '-' + v.substring(4, 11);
        return v;
    };

    const handlePasswordChange = (e) => {
        const val = e.target.value;
        let strength = 0;
        if (val.length >= 8) strength += 33;
        if (/[0-9]/.test(val)) strength += 33;
        if (/[!@#$%^&*]/.test(val)) strength += 34;
        setPasswordStrength(strength);
    };

    const handleSupabaseUpload = async (file) => {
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

    const handleRegisterSubmit = async (values) => {
        const { name, email, password, confirmPassword, role, cnic, phone, address, type } = values;

        if (password !== confirmPassword) return message.error("Passwords do not match");
        if (passwordStrength < 100) return message.error("Password is too weak");

        setIsProcessing(true);
        try {
            await handleRegister({
                name,
                email,
                password,
                role,
                cnic,
                phone,
                address,
                type: role === 'Customer' ? type : undefined,
                avatarUrl: avatarUrl || null,
            });

            message.success("Registration successful! Please login.");
            navigate("/auth/login", { replace: true });
        } catch (err) {
            message.error(err.message || "Registration failed");
        } finally {
            setIsProcessing(false);
        }
    };

    return (
        <main className="auth p-4" style={{ minHeight: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
            <div className="card p-4 mx-auto" style={{ maxWidth: "400px", width: "100%", borderRadius: "15px", boxShadow: "0 4px 12px rgba(0,0,0,0.1)" }}>
                <Title level={2} style={{ textAlign: "center" }}>Register</Title>

                <Form form={form} layout="vertical" onFinish={handleRegisterSubmit}>
                    <div style={{ textAlign: "center", marginBottom: "20px" }}>
                        <Upload beforeUpload={(file) => { handleSupabaseUpload(file); return false; }} showUploadList={false}>
                         {avatarUrl ? (
                         <div style={{ width: "100px", height: "100px", borderRadius: "50%", overflow: "hidden", margin: "0 auto", border: "2px solid gray" }}>
                             <img
                                  src={avatarUrl}style={{ width: "100%", height: "100%", objectFit: "cover" }} alt="profile" />
                         </div>
                         ) : (
                         <Button icon={uploadingImage ? <LoadingOutlined /> : <UploadOutlined />}>
                             {uploadingImage ? "Uploading..." : "Upload Photo"}
                         </Button>
                         )}
                        </Upload>
                    </div>

                    <Form.Item name="name" label="Name" rules={[{ required: true }]}><Input /></Form.Item>
                    <Form.Item name="email" label="Email" rules={[{ required: true, type: 'email' }]}><Input /></Form.Item>

                    <Form.Item name="cnic" label="CNIC" rules={[{ required: true }]}>
                        <Input placeholder="33102-8687279-9" maxLength={15} onChange={(e) => form.setFieldsValue({ cnic: formatCNIC(e.target.value) })} />
                    </Form.Item>

                    <Form.Item name="phone" label="Phone No" rules={[{ required: true }]}>
                        <Input placeholder="0329-02505056" maxLength={12} onChange={(e) => form.setFieldsValue({ phone: formatPhone(e.target.value) })} />
                    </Form.Item>

                    <Form.Item name="address" label="Full Address" rules={[{ required: true }]}><Input.TextArea /></Form.Item>

                    <Form.Item name="role" label="Role" rules={[{ required: true }]}>
                      <Select
                        placeholder="Select a role"
                        options={[
                          { value: 'Customer', label: 'Customer' },
                          { value: 'Worker', label: 'Worker' },
                        ]}
                      />
                    </Form.Item>

                    {selectedRole === 'Customer' && (
                      <Form.Item name="type" label="Customer Type" rules={[{ required: true }]}>
                        <Select
                          placeholder="Select customer type"
                          options={[
                            { value: 'Regular', label: 'Regular' },
                            { value: 'Local', label: 'Local' },
                            { value: 'Official', label: 'Official' },
                          ]}
                        />
                      </Form.Item>
                    )}

                    <Form.Item name="password" label="Password" rules={[{ required: true }]}><Input.Password onChange={handlePasswordChange} /></Form.Item>
                    <Progress percent={passwordStrength} showInfo={false} style={{ marginBottom: "10px" }} />
                    <Form.Item name="confirmPassword" label="Confirm Password" rules={[{ required: true }]}><Input.Password /></Form.Item>

                    <Button type="primary" block htmlType="submit" loading={isProcessing}>Register</Button>
                </Form>

                <div style={{ marginTop: "15px", textAlign: "center" }}>
                    Already have an account? <Link to="/auth/login">Login Here</Link>
                </div>
            </div>
        </main>
    );
}
