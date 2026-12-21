import { Spin } from 'antd';

const ScreenLoader = () => {
    return (
        <div style={{
            position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
            display: 'flex', justifyContent: 'center', alignItems: 'center',
            backgroundColor: '#fff', zIndex: 9999,
        }}>
            <Spin size="large" />
        </div>
    );
};

export default ScreenLoader;