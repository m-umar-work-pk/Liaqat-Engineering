import { useEffect, useState } from 'react';
import { Typography, Button, Card, Row, Col, Space, Statistic, Divider, theme, Spin } from 'antd';
import { useNavigate } from 'react-router-dom';
import api from '@/config/api';
import { BuildOutlined, SettingOutlined, SafetyCertificateOutlined, ArrowRightOutlined } from '@ant-design/icons';

const { Title, Paragraph } = Typography;

export default function Hero() {
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState({ completedProjects: 0, workers: 0, clients: 0 });
    const navigate = useNavigate();
    const { token } = theme.useToken();

    const CURRENT_YEAR = new Date().getFullYear();
    const YEARS_ACTIVE = CURRENT_YEAR - 1998;

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const [statsRes, usersRes, customersRes] = await Promise.all([
                    api.getProjectStats(), api.getUsers(), api.getCustomers(),
                ]);
                const users = usersRes?.users || usersRes || [];
                const customers = customersRes?.customers || customersRes || [];
                setStats({
                    completedProjects: statsRes.completedProjects || 0,
                    workers: users.filter(u => u.role === 'Worker').length,
                    clients: customers.length,
                });
            } catch (error) {
                console.error("Error fetching stats:", error);
            } finally { setLoading(false); }
        };
        fetchStats();
    }, []);

    const services = [
        { icon: <SettingOutlined style={{ fontSize: 32, color: '#1890ff' }} />, title: "Precision Machining", description: "High-tolerance lathe operations, milling, and custom structural component engineering tailored to exact industrial specifications." },
        { icon: <BuildOutlined style={{ fontSize: 32, color: '#52c41a' }} />, title: "Heavy Fabrication", description: "Robust structural steel welding, metal bending, and machinery assembly designed to withstand high-stress environments." },
        { icon: <SafetyCertificateOutlined style={{ fontSize: 32, color: '#faad14' }} />, title: "Maintenance & Repair", description: "Comprehensive diagnostic testing, mechanical overhaul, and reconditioning of old or broken industrial gearboxes and engines." }
    ];

    return (
        <div style={{ backgroundColor: '#fff', borderRadius: 12, width: '100%', maxWidth: 1400, margin: '0 auto' }}>
            {/* Hero Banner */}
            <div style={{
                background: 'linear-gradient(rgba(0, 21, 41, 0.85), rgba(0, 21, 41, 0.9)), url("https://images.unsplash.com/photo-1504917595217-d4dc5ebe6122?auto=format&fit=crop&w=1400&q=80") center/cover no-repeat',
                minHeight: '60vh', margin: '12px 10px 0', borderRadius: 12, padding: '60px 0', display: 'flex', alignItems: 'center'
            }}>
                <div style={{ width: '100%', maxWidth: 1200, margin: '0 auto', zIndex: 1, padding: '0 16px' }}>
                    <Row align="middle" gutter={[32, 32]}>
                        <Col xs={24} lg={20}>
                            <Space orientation="vertical" size="middle">
                                <span style={{ backgroundColor: '#1d3557', color: '#fff', padding: '5px 15px', borderRadius: 10, textTransform: 'uppercase', fontWeight: 'bold', fontSize: 12 }}>
                                    Est. 1998
                                </span>
                                <Title level={1} style={{ color: '#fff', marginBottom: 0, fontSize: 'calc(1.8rem + 1.5vw)', fontWeight: 700 }}>
                                    Next-Gen Engineering & Workshop Solutions
                                </Title>
                                <Paragraph style={{ color: 'rgba(255, 255, 255, 0.85)', fontSize: 'clamp(14px, 1.5vw, 16px)', marginBottom: 16 }}>
                                    Liaqat Engineering Workshop delivers top-tier mechanical fabrication and industrial repairs with absolute pinpoint accuracy.
                                </Paragraph>
                                <Space size="middle" wrap>
                                    <Button type="primary" size="large" onClick={() => navigate('/dashboard/home')} icon={<ArrowRightOutlined />}>Get Started</Button>
                                    <Button variant="outlined" size="large" onClick={() => navigate('/dashboard/about')} icon={<BuildOutlined />}>Our Capabilities</Button>
                                </Space>
                            </Space>
                        </Col>
                    </Row>
                </div>
            </div>

            {/* Stats */}
            <div style={{ padding: '20px 0', margin: '10px 12px', borderRadius: 12, backgroundColor: '#fff', boxShadow: '0 2px 16px rgba(14, 30, 37, 0.12)' }}>
                {loading ? <div style={{ textAlign: 'center', padding: 20 }}><Spin /></div> : (
                    <div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 24px' }}>
                        <Row gutter={[16, 16]} justify="center" style={{ textAlign: 'center' }}>
                            <Col xs={10} sm={8} md={4}><Statistic title="Working Years" value={YEARS_ACTIVE} suffix="+" styles={{ content: { color: '#001529', fontWeight: 'bold', fontSize: 'clamp(18px, 2.5vw, 24px)' } }} /></Col>
                            <Col xs={10} sm={8} md={5}><Statistic title="Projects Completed" value={stats.completedProjects} suffix="+" styles={{ content: { color: '#001529', fontWeight: 'bold', fontSize: 'clamp(18px, 2.5vw, 24px)' } }} /></Col>
                            <Col xs={10} sm={8} md={4}><Statistic title="Trained Workers" value={stats.workers} suffix="+" styles={{ content: { color: '#001529', fontWeight: 'bold', fontSize: 'clamp(18px, 2.5vw, 24px)' } }} /></Col>
                            <Col xs={10} sm={8} md={4}><Statistic title="Clients / Customers" value={stats.clients} suffix="+" styles={{ content: { color: '#001529', fontWeight: 'bold', fontSize: 'clamp(18px, 2.5vw, 24px)' } }} /></Col>
                            <Col xs={10} sm={8} md={4}><Statistic title="Customers Satisfaction" value={98} suffix="%" styles={{ content: { color: '#001529', fontWeight: 'bold', fontSize: 'clamp(18px, 2.5vw, 24px)' } }} /></Col>
                        </Row>
                    </div>
                )}
            </div>

            {/* Services */}
            <div style={{ maxWidth: 1200, margin: '0 auto', padding: 'clamp(24px, 4vw, 48px) 24px' }}>
                <div style={{ textAlign: 'center', marginBottom: 48 }}>
                    <Title level={2}>Our Engineering Expertise</Title>
                    <Divider style={{ maxWidth: 80, margin: '24px auto 0', borderWidth: 3, borderColor: '#1890ff' }} />
                </div>
                <Row gutter={[24, 24]}>
                    {services.map((service, idx) => (
                        <Col xs={24} md={8} key={idx}>
                            <Card hoverable variant="border" style={{ height: '100%', borderRadius: 12 }} styles={{ body: { padding: 'clamp(16px, 3vw, 32px) clamp(12px, 2vw, 24px)' } }}>
                                <div style={{ marginBottom: 16 }}>{service.icon}</div>
                                <Title level={4}>{service.title}</Title>
                                <Paragraph style={{ color: token.colorTextSecondary }}>{service.description}</Paragraph>
                            </Card>
                        </Col>
                    ))}
                </Row>
            </div>
        </div>
    );
}
