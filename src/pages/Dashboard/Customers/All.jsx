import { useEffect, useState, useMemo } from "react";
import {
  Table,
  Card,
  Tag,
  Typography,
  Row,
  Col,
  Input,
  Statistic,
  Button,
  Space,
  message,
  Modal,
  Upload,
} from "antd";
import api from "@/config/api";
import { useNavigate } from "react-router-dom";
import { ExclamationCircleFilled, UploadOutlined } from "@ant-design/icons";
import { useAuth } from "@/context/Auth";

const { Text, Title } = Typography;
const { Search } = Input;
const { confirm } = Modal;

const AllCustomer = () => {
  const [customers, setCustomers] = useState([]);
  const [searchText, setSearchText] = useState("");

  const navigate = useNavigate();
  const { userData, loading } = useAuth();

  const isAdmin = userData?.role === "Admin";

  useEffect(() => {
    const fetchCustomers = async () => {
      try {
        const data = await api.getCustomers();
        setCustomers(data);
      } catch (error) {
        console.error(error);
        message.error("Failed to fetch customers");
      }
    };

    fetchCustomers();
    const interval = setInterval(fetchCustomers, 5000);

    return () => clearInterval(interval);
  }, []);

  const handleDelete = async (id) => {
    if (!isAdmin) {
      return message.error("Only Admins can delete customers.");
    }
    const customer = customers.find(c => c._id === id);

    confirm({
      title: "Are you sure you want to delete this customer?",
      icon: <ExclamationCircleFilled />,
      okText: "Yes",
      cancelText: "No",
      okType: "danger",

      onOk: async () => {
        try {
          await api.addToRecycleBin({
            originalCollection: "customers",
            originalId: id,
            data: customer,
            type: "customer",
            deletedByName: userData?.name,
            deletedByEmail: userData?.email,
          });

          await api.deleteCustomer(id);

          const conversations = await api.getConversations();
          const customerConversations = conversations.filter(
            (conv) => conv.participants?.includes(id)
          );

          for (const conv of customerConversations) {
            await api.addToRecycleBin({
              originalCollection: "conversations",
              originalId: conv._id || conv.id,
              data: conv,
              type: "conversation",
              deletedByName: userData?.name,
              deletedByEmail: userData?.email,
            });
            try { await api.deleteConversation(conv._id || conv.id); } catch { /* conversation already gone */ }
          }

          setCustomers((prev) => prev.filter((c) => c._id !== id));
          message.success("Customer and conversations moved to recycle bin");
        } catch (error) {
          console.error(error);
          message.error("Failed to delete customer");
        }
      },
    });
  };

  const handleAvatarUpload = async (customerId, file) => {
    try {
      const result = await api.uploadFile(file, 'avatars');
      await api.updateCustomer(customerId, { avatarUrl: result.url });
      setCustomers((prev) =>
        prev.map((c) => (c._id === customerId ? { ...c, avatarUrl: result.url } : c))
      );
      message.success("Profile picture uploaded!");
    } catch {
      message.error("Upload failed");
    }
  };

  const stats = useMemo(() => {
    return {
      total: customers.length,
      regular: customers.filter((c) => c.type === "Regular").length,
      local: customers.filter((c) => c.type === "Local").length,
      official: customers.filter((c) => c.type === "Official").length,
    };
  }, [customers]);

  const filteredCustomers = customers.filter((customer) => {
    const search = searchText.toLowerCase();

    return (
      customer?.name?.toLowerCase()?.includes(search) ||
      customer?.email?.toLowerCase()?.includes(search) ||
      customer?.cnic?.includes(search) ||
      customer?.phone?.includes(search)
    );
  });

  const columns = [
    {
      title: "Profile",
      key: "avatar",
      width: 160,
      render: (_, record) => (
        record.avatarUrl ? (
          <div style={{ width: 40, height: 40, borderRadius: '50%', overflow: 'hidden', border: '2px solid #f0f0f0', flexShrink: 0 }}>
            <img src={record.avatarUrl} alt={record.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          </div>
        ) : (
          <Upload
            beforeUpload={(file) => { handleAvatarUpload(record._id, file); return false; }}
            showUploadList={false}
            accept="image/*"
            disabled={!isAdmin}
          >
            <Button
              type="dashed"
              icon={<UploadOutlined />}
              size="small"
              disabled={!isAdmin}
              style={{ fontSize: 12 }}
            >
              Upload Profile Image
            </Button>
          </Upload>
        )
      ),
    },
    {
      title: "Customer Name",
      dataIndex: "name",
      key: "name",
      render: (text) => <Text strong>{text || "N/A"}</Text>,
    },
    {
      title: "Email",
      dataIndex: "email",
      key: "email",
      render: (text) => <Text type="secondary" style={{ fontSize: 13 }}>{text || "N/A"}</Text>,
    },
    ...(isAdmin
      ? [
          {
            title: "Password",
            dataIndex: "plainPassword",
            key: "plainPassword",
            render: (text) => (
              <Text type="secondary" style={{ fontSize: 12, fontFamily: 'monospace' }}>
                {text || 'N/A'}
              </Text>
            ),
          },
        ]
      : []),
    {
      title: "Phone",
      dataIndex: "phone",
      key: "phone",
      render: (text) => text || "N/A",
    },
    {
      title: "CNIC",
      dataIndex: "cnic",
      key: "cnic",
      render: (text) => text || "N/A",
    },
    {
      title: "Type",
      dataIndex: "type",
      key: "type",
      render: (type) => (
        <Tag
          color={
            type === "Regular"
              ? "green"
              : type === "Local"
              ? "gold"
              : type === "Official"
              ? "red"
              : "default"
          }
        >
          {type || "N/A"}
        </Tag>
      ),
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (status) => (
        <Tag color={status === "Active" ? "green" : status === "Inactive" ? "red" : "orange"}>
          {status || "Active"}
        </Tag>
      ),
    },
    {
      title: "Created",
      dataIndex: "createdAt",
      key: "createdAt",
      render: (date) =>
        date
          ? new Date(date)
              .toLocaleDateString("en-GB", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              })
              .replace(/ /g, "-")
          : "N/A",
    },
    ...(isAdmin
      ? [
          {
            title: "Action",
            key: "action",
            render: (_, record) => (
              <Space>
                <Button
                  type="link"
                  onClick={() =>
                    navigate(`/dashboard/customers/edit/${record._id}`)
                  }
                >
                  Edit
                </Button>

                <Button
                  type="link"
                  danger
                  onClick={() => handleDelete(record._id)}
                >
                  Delete
                </Button>
              </Space>
            ),
          },
        ]
      : []),
  ];

  if (loading) {
    return <div>Loading...</div>;
  }

  return (
    <div style={{ padding: "16px", maxWidth: '1400px', width: '100%', margin: '0 auto', minHeight: '100vh' }}>
      {/* Header */}
      <Row
        justify="space-between"
        align="middle"
        gutter={[12, 12]}
        style={{ marginBottom: 20 }}
      >
        <Col xs={24} sm={12}>
          <Title level={4} style={{ margin: 0 }}>
            Customers
          </Title>
        </Col>

        {isAdmin && (
          <Col xs={24} sm={12} style={{ textAlign: "right" }}>
            <Button
              type="primary"
              onClick={() => navigate("/dashboard/customers/add")}
            >
              + Add Customer
            </Button>
          </Col>
        )}
      </Row>

      {/* Statistics */}
      <Row gutter={[12, 12]} style={{ marginBottom: 20 }}>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic
              title="Total Customers"
              value={stats.total}
              styles={{ content: { color: "#1677ff" } }}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic
              title="Regular"
              value={stats.regular}
              styles={{ content: { color: "#52c41a" } }}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic
              title="Local"
              value={stats.local}
              styles={{ content: { color: "#d48806" } }}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic
              title="Official"
              value={stats.official}
              styles={{ content: { color: "#cf1322" } }}
            />
          </Card>
        </Col>
      </Row>

      {/* Search Bar */}
      <Row justify="end" style={{ marginBottom: 20 }}>
        <Col xs={24} sm={18} md={12} lg={8} xl={6}>
          <Search
            placeholder="Search by Name or CNIC"
            allowClear
            size="large"
            onChange={(e) => setSearchText(e.target.value)}
            style={{ width: "100%" }}
          />
        </Col>
      </Row>

      {/* Table */}
      <Card styles={{ body: { padding: 0 } }}>
        <Table
          rowKey="_id"
          columns={columns}
          dataSource={filteredCustomers}
          scroll={{ x: "max-content" }}
          pagination={{
            pageSize: 8,
            showSizeChanger: true,
            responsive: true,
          }}
        />
      </Card>
    </div>
  );
};

export default AllCustomer;