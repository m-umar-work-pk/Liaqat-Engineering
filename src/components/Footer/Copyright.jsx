import { useState } from 'react';
import { Col, Row, Typography } from 'antd';

const { Paragraph } = Typography;

const Copyright = () => {
    const [year] = useState(new Date().getFullYear());

    return (
        <footer style={{ backgroundColor: '#001529', padding: '14px 0', marginTop: 'auto', textAlign: 'center' }}>
            <div style={{ maxWidth: '1200px', width: '100%', margin: '0 auto', padding: '0 20px' }}>
                <Row justify="center" align="middle">
                    <Col span={24}>
                        <Paragraph style={{ color: '#ffffff', margin: 0 }}>
                            &copy; {year} <strong>Liaqat Engineering Workshop</strong>. All Rights Reserved.
                        </Paragraph>
                    </Col>
                </Row>
            </div>
        </footer>
    );
};

export default Copyright;
