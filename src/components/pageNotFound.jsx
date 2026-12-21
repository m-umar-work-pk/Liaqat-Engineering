import { Typography, Button, Result } from 'antd';
import { useNavigate } from 'react-router-dom';
import { HomeOutlined } from '@ant-design/icons';
import { useAuth } from '@/context/Auth';

const { Title, Paragraph } = Typography;

const PageNotFound = () => {
    const navigate = useNavigate();
    const { user, userData } = useAuth();

    const getDashboardPath = () => {
        if (!user) return '/';
        if (userData?.role === 'Admin') return '/dashboard';
        if (userData?.role === 'Worker') return '/dashboard';
        if (userData?.role === 'Customer') return '/dashboard';
        return '/dashboard';
    };

    return (
        <main 
            className="d-flex align-items-center justify-content-center" 
            style={{ 
                minHeight: '80vh', 
                backgroundColor: '#f9f9f9',
                padding: 24
            }}
        >
            <Result
                status="404"
                title={
                    <Title level={1} style={{ color: '#001529', marginBottom: '10px' }}>
                        404
                    </Title>
                }
                subTitle={
                    <div style={{ maxWidth: '400px', width: '100%', margin: '0 auto' }}>
                        <Title level={3}>Oops! Page Not Found.</Title>
                        <Paragraph style={{ color: '#666' }}>
                            Sorry, the page you are looking for does not exist or has been moved. 
                            Let's get you back to the main dashboard.
                        </Paragraph>
                    </div>
                }
                extra={
                    <Button 
                        type="primary" 
                        size="large" 
                        icon={<HomeOutlined />} 
                        onClick={() => navigate(getDashboardPath())}
                        style={{ backgroundColor: '#001529', borderColor: '#001529' }}
                    >
                        Return to Dashboard
                    </Button>
                }
            />
        </main>
    );
};

export default PageNotFound;
