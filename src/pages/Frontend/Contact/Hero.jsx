import { useState } from 'react';
import { Layout, Typography, Row, Col, Space, Card, Form, Input, Button, message } from 'antd';
import { PhoneOutlined, EnvironmentOutlined, MailOutlined, ClockCircleOutlined, SendOutlined } from '@ant-design/icons';
import api from '@/config/api';

const { Content } = Layout;
const { Title, Paragraph, Text } = Typography;
const { TextArea } = Input;

const CONTACT_INFO = [
    { icon: <PhoneOutlined style={{ fontSize: 20, color: '#1890ff' }} />, title: "Administrator", info: "+92 (321) 6649545" },
    { icon: <PhoneOutlined style={{ fontSize: 20, color: '#1890ff' }} />, title: "Engineer", info: "+92 (315) 6649545" },
    { icon: <PhoneOutlined style={{ fontSize: 20, color: '#1890ff' }} />, title: "CEO", info: "+92 (300) 6649545" },
    { icon: <MailOutlined style={{ fontSize: 20, color: '#52c41a' }} />, title: "Email", info: "Liaqat_Engineering.Works@gmail.com" },
    { icon: <EnvironmentOutlined style={{ fontSize: 20, color: '#faad14' }} />, title: "Location", info: "Industrial Area, Nashatabad, Faisalabad" },
    { icon: <ClockCircleOutlined style={{ fontSize: 20, color: '#13c2c2' }} />, title: "Hours", info: "Mon-Sat: 09:00 AM - 10:00 PM" }
];

const Hero = () => {
    const [form] = Form.useForm();
    const [loading, setLoading] = useState(false);

    const onFinish = async (values) => {
        setLoading(true);
        try {
            await api.createInquiry(values);
            message.success('Inquiry submitted successfully!');
            form.resetFields();
        } catch (err) {
            message.error(err.message || 'Failed to submit inquiry');
        } finally { setLoading(false); }
    };

    return (
        <Layout style={{ backgroundColor: '#fff' }}>
            <Content>
                {/* Banner */}
                <div style={{ background: '#001529', padding: 'clamp(32px, 6vw, 60px) 0', textAlign: 'center' }}>
                    <Title level={1} style={{ color: '#fff', fontSize: 'clamp(1.5rem, 4vw, 2.5rem)' }}>Connect With Our Engineers</Title>
                    <Paragraph style={{ color: 'rgba(255,255,255,0.75)', fontSize: 'clamp(14px, 1.5vw, 18px)', padding: '0 16px' }}>
                        Have a complex machinery blueprint? Send us a brief or visit us directly.
                    </Paragraph>
                </div>

                {/* Content */}
                <div style={{ maxWidth: 1200, margin: '0 auto', padding: 'clamp(32px, 5vw, 64px) 24px' }}>
                    <Row gutter={[48, 48]}>
                        <Col xs={24} lg={10}>
                            <Title level={2} style={{ fontSize: 'clamp(1.3rem, 3vw, 2rem)' }}>Get In Touch</Title>
                            <Row gutter={[16, 16]}>
                                {CONTACT_INFO.map((item, idx) => (
                                    <Col xs={24} sm={12} lg={24} key={idx}>
                                        <Card variant="borderless" style={{ backgroundColor: '#fafafa' }}>
                                            <Space align="start">
                                                {item.icon}
                                                <div>
                                                    <Text type="secondary" style={{ display: 'block', fontSize: 12, textTransform: 'uppercase' }}>{item.title}</Text>
                                                    <Text strong style={{ display: 'block', fontSize: 'clamp(12px, 1.2vw, 14px)' }}>{item.info}</Text>
                                                </div>
                                            </Space>
                                        </Card>
                                    </Col>
                                ))}
                            </Row>
                        </Col>

                        <Col xs={24} lg={14}>
                            <Card style={{ borderRadius: 12, boxShadow: '0 8px 24px rgba(0,0,0,0.05)' }}>
                                <Title level={3}>Project Inquiry</Title>
                                <Form form={form} layout="vertical" onFinish={onFinish}>
                                    <Row gutter={16}>
                                        <Col xs={24} sm={12}><Form.Item label="Name" name="name" rules={[{ required: true }]}><Input size="large" /></Form.Item></Col>
                                        <Col xs={24} sm={12}><Form.Item label="Company" name="company"><Input size="large" /></Form.Item></Col>
                                    </Row>
                                    <Form.Item label="Email" name="email" rules={[{ required: true, type: 'email' }]}><Input size="large" /></Form.Item>
                                    <Form.Item label="Subject" name="subject" rules={[{ required: true }]}><Input size="large" /></Form.Item>
                                    <Form.Item label="Message" name="message" rules={[{ required: true }]}><TextArea rows={5} /></Form.Item>
                                    <Button type="primary" htmlType="submit" size="large" icon={<SendOutlined />} block loading={loading}>Send Message</Button>
                                </Form>
                            </Card>
                        </Col>
                    </Row>
                </div>
            </Content>
        </Layout>
    );
};

export default Hero;
