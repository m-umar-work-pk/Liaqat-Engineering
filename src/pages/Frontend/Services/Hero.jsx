import { Layout, Typography, Row, Col, Card, Tag, Button, Divider, theme } from 'antd';
import { SettingOutlined, BuildOutlined, SafetyCertificateOutlined, ToolOutlined, DashboardOutlined, HeatMapOutlined, ArrowRightOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';

const { Content } = Layout;
const { Title, Paragraph, Text } = Typography;

const INDUSTRIAL_SERVICES = [
    { icon: <SettingOutlined style={{ fontSize: 28, color: '#1890ff' }} />, title: "Precision Turning & Milling", tag: "Machining", description: "High-tolerance turning, surface grinding, and multi-axis vertical milling for raw metal stocks.", capabilities: ["Tolerance levels down to ±0.01mm", "Internal/External Threading", "Cylinder Re-boring"] },
    { icon: <BuildOutlined style={{ fontSize: 28, color: '#52c41a' }} />, title: "Heavy Structural Fabrication", tag: "Welding", description: "Robust structural iron works, steel beam modifications, and structural enclosure assembly.", capabilities: ["Certified MIG / TIG / Arc welding", "Heavy Sheet Metal Bending", "Custom Bracket Foundations"] },
    { icon: <SafetyCertificateOutlined style={{ fontSize: 28, color: '#faad14' }} />, title: "Industrial Gearbox Overhaul", tag: "Maintenance", description: "Complete failure diagnostics, planetary gear tooth restoration, bearing extractions, and casing seal replacements.", capabilities: ["Backlash Correction Testing", "Seals & Sealants Replacement", "High-Load Run Inspections"] },
    { icon: <ToolOutlined style={{ fontSize: 28, color: '#722ed1' }} />, title: "Custom Machinery Blueprinting", tag: "Engineering", description: "Converting physical component templates or basic hand-drawn design briefs into production-ready components.", capabilities: ["Reverse Engineering Specs", "Material Stress Assessment", "Prototype Test Runs"] },
    { icon: <DashboardOutlined style={{ fontSize: 28, color: '#13c2c2' }} />, title: "Pump & Engine Valve Reseating", tag: "Reconditioning", description: "Restoring maximum compression levels in heavy-duty agricultural hydraulic pumps and combustion engines.", capabilities: ["Surface Flatness Trueing", "Pressure Seal Verification", "Manifold Re-sleeving"] },
    { icon: <HeatMapOutlined style={{ fontSize: 28, color: '#eb2f96' }} />, title: "Shaft Straightening & Hardening", tag: "Metals Processing", description: "Eliminating structural warping across long industrial conveyor axles and power transmission shafts.", capabilities: ["Dial-Indicator Alignment", "Thermal Strain Relief", "Keyway Key Channel Cutouts"] }
];

const Hero = () => {
    const navigate = useNavigate();
    const { token } = theme.useToken();

    return (
        <Layout style={{ minHeight: '100vh', backgroundColor: '#fff' }}>
            <Content>
                {/* Banner */}
                <div style={{ background: 'linear-gradient(rgba(0, 21, 41, 0.85), rgba(0, 21, 41, 0.95))', padding: 'clamp(40px, 8vw, 80px) 0', textAlign: 'center' }}>
                    <div style={{ maxWidth: 800, width: '100%', margin: '0 auto', padding: '0 24px' }}>
                        <Title level={1} style={{ color: '#fff', marginBottom: 8, fontWeight: 700, fontSize: 'clamp(1.5rem, 4vw, 2.5rem)' }}>
                            Industrial Workshop Capabilities
                        </Title>
                        <Paragraph style={{ color: 'rgba(255, 255, 255, 0.75)', fontSize: 'clamp(14px, 1.5vw, 18px)' }}>
                            Discover our robust suite of engineering solutions designed for high-tolerance industrial demands.
                        </Paragraph>
                    </div>
                </div>

                {/* Services Grid */}
                <div style={{ maxWidth: 1200, margin: '0 auto', padding: 'clamp(32px, 5vw, 64px) 24px' }}>
                    <Row gutter={[24, 24]}>
                        {INDUSTRIAL_SERVICES.map((item, idx) => (
                            <Col xs={24} sm={12} lg={8} key={idx}>
                                <Card hoverable variant="borderless" style={{ height: '100%', boxShadow: '0 4px 14px rgba(0,0,0,0.04)', borderRadius: 12 }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16, flexWrap: 'wrap', gap: 8 }}>
                                        <div style={{ background: '#f5f5f5', padding: 12, borderRadius: 8 }}>{item.icon}</div>
                                        <Tag color="blue">{item.tag}</Tag>
                                    </div>
                                    <Title level={4} style={{ fontSize: 'clamp(16px, 1.5vw, 20px)' }}>{item.title}</Title>
                                    <Paragraph style={{ color: token.colorTextSecondary, minHeight: 72, fontSize: 'clamp(13px, 1.2vw, 14px)' }}>{item.description}</Paragraph>
                                    <Divider />
                                    <Text strong style={{ fontSize: 12, textTransform: 'uppercase' }}>Technical Framework:</Text>
                                    <ul style={{ paddingLeft: 16, marginTop: 8, color: token.colorTextSecondary, fontSize: 'clamp(12px, 1.1vw, 14px)' }}>
                                        {item.capabilities.map((cap, i) => <li key={i}>{cap}</li>)}
                                    </ul>
                                </Card>
                            </Col>
                        ))}
                    </Row>
                </div>

                {/* CTA */}
                <div style={{ backgroundColor: '#fafafa', padding: 'clamp(32px, 5vw, 64px) 24px', borderTop: '1px solid #f0f0f0', textAlign: 'center' }}>
                    <Title level={3} style={{ fontSize: 'clamp(1.2rem, 2.5vw, 1.8rem)' }}>Need a Custom Machine Component Fabricated?</Title>
                    <Paragraph style={{ color: token.colorTextSecondary, maxWidth: 600, margin: '0 auto 24px' }}>
                        Reach out to coordinate with our plant floor manager regarding your blueprints.
                    </Paragraph>
                    <Button type="primary" size="large" icon={<ArrowRightOutlined />} onClick={() => navigate('/dashboard/contact')}>
                        Request a Consultation
                    </Button>
                </div>
            </Content>
        </Layout>
    );
};

export default Hero;
