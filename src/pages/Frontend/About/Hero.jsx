import { Layout, Typography, Row, Col, Card, Timeline, theme } from 'antd';
import { GoldOutlined, AimOutlined, SafetyOutlined, RocketOutlined } from '@ant-design/icons';

const { Content } = Layout;
const { Title, Paragraph, Text } = Typography;

const CORE_VALUES = [
    { icon: <AimOutlined style={{ fontSize: 24, color: '#1890ff' }} />, title: "Absolute Precision", description: "We work down to micrometers. Our commitment to strict tolerance levels ensures every fabricated gear fits seamlessly." },
    { icon: <SafetyOutlined style={{ fontSize: 24, color: '#52c41a' }} />, title: "Uncompromising Safety", description: "Heavy machinery demands structural integrity. We perform rigorous stress testing and ultrasonic checks on high-pressure welds." },
    { icon: <GoldOutlined style={{ fontSize: 24, color: '#faad14' }} />, title: "Premium Materials", description: "From high-tensile carbon steels to industrial alloys, we prioritize quality to survive punishing working conditions." }
];

const MILESTONES = [
    { children: (<><Text strong style={{ display: 'block', fontSize: 16, color: '#1890ff' }}>1998</Text><Text strong>Workshop Foundation</Text><p>Opened as a localized repair hub focusing on agricultural custom shafts.</p></>) },
    { children: (<><Text strong style={{ display: 'block', fontSize: 16, color: '#1890ff' }}>2007</Text><Text strong>Heavy Fabrication Expansion</Text><p>Invested in professional industrial MIG/TIG welding and structural metal bending.</p></>) },
    { children: (<><Text strong style={{ display: 'block', fontSize: 16, color: '#1890ff' }}>2015</Text><Text strong>High-Tolerance Overhaul</Text><p>Launched deep diagnostic testing and planetary gearbox rebuilding branches.</p></>) },
    { children: (<><Text strong style={{ display: 'block', fontSize: 16, color: '#1890ff' }}>Present</Text><Text strong>Digital System Integration</Text><p>Deploying web interfaces to streamline engineering consultations and production tracking.</p></>) }
];

const Hero = () => {
    const { token } = theme.useToken();

    return (
        <Layout style={{ backgroundColor: '#fff' }}>
            <Content>
                {/* Banner */}
                <div style={{ background: 'linear-gradient(rgba(0, 21, 41, 0.85), rgba(0, 21, 41, 0.95))', padding: 'clamp(40px, 8vw, 80px) 0', textAlign: 'center' }}>
                    <div style={{ maxWidth: 800, width: '100%', margin: '0 auto', padding: '0 24px' }}>
                        <RocketOutlined style={{ fontSize: 36, color: '#1890ff', marginBottom: 8 }} />
                        <Title level={1} style={{ color: '#fff', marginBottom: 8, fontWeight: 700, fontSize: 'clamp(1.5rem, 4vw, 2.5rem)' }}>Our Heritage & Mission</Title>
                        <Paragraph style={{ color: 'rgba(255,255,255,0.75)', fontSize: 'clamp(14px, 1.5vw, 18px)' }}>
                            For over two decades, Liaqat Engineering Workshop has been a trusted benchmark for high-caliber industrial manufacturing.
                        </Paragraph>
                    </div>
                </div>

                {/* Story Section */}
                <div style={{ maxWidth: 1200, width: '100%', margin: '0 auto', padding: 'clamp(32px, 5vw, 64px) 24px' }}>
                    <Row gutter={[48, 32]} align="middle">
                        <Col xs={24} md={12}>
                            <Title level={2} style={{ fontSize: 'clamp(1.3rem, 3vw, 2rem)' }}>Engineered to Last</Title>
                            <Paragraph style={{ fontSize: 'clamp(14px, 1.2vw, 16px)', lineHeight: 1.7, color: token.colorTextSecondary }}>
                                Founded in 1998, we scaled from manual lathe repairs to integrated automated machinery pipelines. Today, we anchor operational workflows for major manufacturing networks.
                            </Paragraph>
                        </Col>
                        <Col xs={24} md={12}>
                            <img src="https://encrypted-tbn3.gstatic.com/licensed-image?q=tbn:ANd9GcRe9f8LgkEXW82tLZRNbMHXjDOJtOn1z25BixgZY1y6sMlbc_tqh7aabpNtcbCyIaMZZSJCT8uDDgIVG40" alt="Workshop" style={{ width: '100%', height: 'clamp(200px, 30vw, 340px)', objectFit: 'cover', borderRadius: 12 }} />
                        </Col>
                    </Row>
                </div>

                {/* Core Values */}
                <div style={{ backgroundColor: '#f5f5f5', padding: 'clamp(32px, 5vw, 64px) 0' }}>
                    <div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 24px' }}>
                        <Title level={2} style={{ textAlign: 'center', marginBottom: 48 }}>The Pillars of Our Operations</Title>
                        <Row gutter={[24, 24]}>
                            {CORE_VALUES.map((val, i) => (
                                <Col xs={24} md={8} key={i}>
                                    <Card variant="borderless" style={{ height: '100%', borderRadius: 12 }}>
                                        {val.icon}
                                        <Title level={4} style={{ marginTop: 16 }}>{val.title}</Title>
                                        <Paragraph style={{ color: token.colorTextSecondary }}>{val.description}</Paragraph>
                                    </Card>
                                </Col>
                            ))}
                        </Row>
                    </div>
                </div>

                {/* Timeline */}
                <div style={{ maxWidth: 900, margin: '0 auto', padding: 'clamp(32px, 5vw, 64px) 24px' }}>
                    <Title level={2} style={{ textAlign: 'center', marginBottom: 48 }}>Milestones of Growth</Title>
                    <Timeline mode="alternate" items={MILESTONES} />
                </div>
            </Content>
        </Layout>
    );
};

export default Hero;
