import { useState, useEffect } from "react";
import { Layout, Menu, Typography, Avatar, Dropdown, Space, Spin, Button, Drawer } from "antd";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/Auth";
import { LogoutOutlined, DashboardOutlined, UserOutlined, MenuFoldOutlined, MenuUnfoldOutlined } from "@ant-design/icons";
import api from "@/config/api";
import { startHeartbeat, stopHeartbeat } from "@/utils/location";
import { getMenuItems } from "./MenuItems";
import Routes from "./Routes";
import logo from "../../../public/logo.jpg";

const { Header, Content, Footer, Sider } = Layout;
const { Title, Text } = Typography;

const Dashboard = () => {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 992);
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Adjust during render: collapse the sidebar whenever we enter the mobile layout
  const [wasMobile, setWasMobile] = useState(false);
  if (isMobile !== wasMobile) {
    setWasMobile(isMobile);
    if (isMobile) setCollapsed(true);
  }

  const { user, handleLogout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 992);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    const fetchUserData = async () => {
      if (!user?.uid) { setLoading(false); return; }
      try {
        const res = await api.getMe();
        if (res.user) setUserData(res.user);
      } catch (error) {
        console.error("Error fetching user data:", error);
      } finally { setLoading(false); }
    };
    fetchUserData();
  }, [user]);

  useEffect(() => {
    startHeartbeat(60000);
    return () => stopHeartbeat();
  }, []);

  const profileMenuItems = [
    { key: "0", label: <strong>{userData?.name || "User"}</strong>, disabled: true },
    { key: "1", label: "Dashboard", icon: <DashboardOutlined />, onClick: () => { navigate("/dashboard/dashboard"); if (isMobile) setMobileOpen(false); } },
    { key: "3", label: "Logout", icon: <LogoutOutlined />, danger: true, onClick: handleLogout },
  ];

  const siderStyle = { height: '100vh', position: 'sticky', top: 0 };

  const logoArea = (
    <div className="d-flex align-items-center justify-content-center" style={{ padding: collapsed && !isMobile ? "12px 0" : "12px 16px", height: 64, borderBottom: "1px solid rgba(255,255,255,0.1)", background: "#001529", position: "sticky", top: 0, zIndex: 10 }}>
      <img src={logo} alt="logo" style={{ width: 40, height: 40, borderRadius: '50%', objectFit: 'cover', border: "2px solid rgba(255,255,255,0.3)", flexShrink: 0 }} />
      {(!collapsed || isMobile) && (
        <Title level={5} className="mb-0 text-white" style={{ fontSize: 15, whiteSpace: 'nowrap', fontWeight: 600, marginLeft: 10 }}>
          Liaqat Engineering
        </Title>
      )}
    </div>
  );

  const menuContent = (
    <div style={{ overflowY: 'auto', overflowX: 'hidden', height: isMobile ? '100%' : 'calc(100vh - 64px)' }}>
      <Menu theme="dark" mode="inline" defaultSelectedKeys={["1"]} items={getMenuItems(userData?.role)} style={{ paddingBottom: 16 }}
        onClick={() => { if (isMobile) setMobileOpen(false); }}
      />
    </div>
  );

  if (loading) return <div className="vh-100 d-flex justify-content-center align-items-center"><Spin size="large" /></div>;

  return (
    <Layout style={{ minHeight: '100vh' }}>
      {/* Desktop Sider */}
      {!isMobile && (
        <Sider collapsible collapsed={collapsed} onCollapse={setCollapsed} collapsedWidth={70} trigger={null} style={siderStyle}>
          {logoArea}
          {menuContent}
        </Sider>
      )}

      {/* Mobile Drawer */}
      <Drawer
        placement="left"
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        size={260}
        styles={{ body: { padding: 0, background: '#001529' }, header: { display: 'none' } }}
        closable={false}
      >
        {logoArea}
        {menuContent}
      </Drawer>

      <Layout style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
        <Header className="d-flex align-items-center justify-content-between" style={{ backgroundColor: "#001529", flexShrink: 0, padding: isMobile ? '0 12px' : '0 24px' }}>
          <Button type="text" icon={isMobile ? <MenuUnfoldOutlined /> : (collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />)}
            onClick={() => isMobile ? setMobileOpen(true) : setCollapsed(!collapsed)}
            style={{ color: 'white', fontSize: 18 }}
          />
          <Space size="middle">
            <Text style={{ color: "whitesmoke" }} className="d-none d-sm-inline">{userData?.name || "User"}</Text>
            <Dropdown menu={{ items: profileMenuItems }} trigger={["click"]} placement="bottomRight">
              <Avatar size={40} src={userData?.avatarUrl} icon={<UserOutlined />}
                style={{ cursor: "pointer", backgroundColor: "#75797e", objectFit: "cover" }}
                onError={(e) => { e.target.style.display = 'none'; return true; }}
              />
            </Dropdown>
          </Space>
        </Header>

        <Content style={{ flex: 1, padding: isMobile ? 8 : 16 }}>
          <div className="card border-0" style={{ height: '100%', padding: isMobile ? 12 : 24, borderRadius: 10 }}>
            <Routes />
          </div>
        </Content>

        <Footer className="text-center" style={{ flexShrink: 0, backgroundColor: "#001529", color: "white", padding: isMobile ? '12px 16px' : '24px 50px', fontSize: isMobile ? 12 : 14 }}>
          © {new Date().getFullYear()} Liaqat Engineering Workshop.
        </Footer>
      </Layout>
    </Layout>
  );
};

export default Dashboard;
