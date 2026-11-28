import { useEffect, useMemo, useState } from "react";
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
  Form,
  Select,
} from "antd";
import { collection, onSnapshot, addDoc, updateDoc, doc } from "firebase/firestore";
import { firestore } from "@/config/firebase";
import { softDeleteFromFirestore } from "@/services/recyclebin";
import { useAuth } from "@/context/Auth";
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  PhoneOutlined,
  MailOutlined,
} from "@ant-design/icons";

const { Title, Text, Paragraph } = Typography;
const { Search } = Input;

const SPECIALTIES = [
  "Electrical",
  "Mechanical",
  "Hardware",
  "Fabrication",
  "Consumables",
  "Tools",
  "General",
];

const SUPPLIER_STATUS = ["Active", "Inactive"];

const Suppliers = () => {
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchText, setSearchText] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);

  const [form] = Form.useForm();
  const { user, userData } = useAuth();
  const isAdmin = userData?.role === "Admin";
  const canManage = isAdmin || userData?.role === "Worker";

  useEffect(() => {
    const unsub = onSnapshot(
      collection(firestore, "suppliers"),
      (snap) => {
        setSuppliers(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setLoading(false);
      },
      (err) => {
        console.error("suppliers subscription failed:", err);
        setLoading(false);
      }
    );
    return () => unsub();
  }, []);

  const stats = useMemo(() => {
    const active = suppliers.filter((s) => (s.status || "Active") === "Active").length;
    return { total: suppliers.length, active, inactive: suppliers.length - active };
  }, [suppliers]);

  const filtered = useMemo(() => {
    const search = searchText.toLowerCase();
    return suppliers.filter((s) => {
      const matchesSearch =
        (s.name || "").toLowerCase().includes(search) ||
        (s.contactPerson || "").toLowerCase().includes(search) ||
        (s.phone || "").toLowerCase().includes(search) ||
        (s.specialty || "").toLowerCase().includes(search);
      const matchesStatus = statusFilter === "All" || (s.status || "Active") === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [suppliers, searchText, statusFilter]);

  const openCreate = () => {
    setEditing(null);
    form.resetFields();
    form.setFieldsValue({ status: "Active", specialty: "General" });
    setIsModalOpen(true);
  };

  const openEdit = (record) => {
    setEditing(record);
    form.setFieldsValue({
      name: record.name,
      contactPerson: record.contactPerson,
      phone: record.phone,
      email: record.email,
      address: record.address,
      specialty: record.specialty,
      status: record.status || "Active",
      notes: record.notes,
    });
    setIsModalOpen(true);
  };

  const handleSave = async (values) => {
    setSaving(true);
    try {
      const payload = {
        name: values.name || "",
        contactPerson: values.contactPerson || "",
        phone: values.phone || "",
        email: values.email || "",
        address: values.address || "",
        specialty: values.specialty || "General",
        status: values.status || "Active",
        notes: values.notes || "",
        updatedAt: new Date().toISOString(),
      };

      if (editing) {
        await updateDoc(doc(firestore, "suppliers", editing.id), payload);
        message.success("Supplier updated");
      } else {
        await addDoc(collection(firestore, "suppliers"), {
          ...payload,
          createdAt: new Date().toISOString(),
          createdBy: user?.email || user?.uid || null,
        });
        message.success("Supplier added");
      }

      setIsModalOpen(false);
      form.resetFields();
      setEditing(null);
    } catch (err) {
      console.error(err);
      message.error("Failed to save supplier");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (record) => {
    if (!isAdmin) return message.error("Only Admins can delete suppliers.");
    Modal.confirm({
      title: `Move "${record.name || "this supplier"}" to the recycle bin?`,
      okText: "Delete",
      okType: "danger",
      cancelText: "Cancel",
      onOk: async () => {
        try {
          await softDeleteFromFirestore("suppliers", record.id, record, user?.email || user?.uid);
          message.success("Supplier moved to recycle bin");
        } catch (err) {
          console.error(err);
          message.error("Failed to delete supplier");
        }
      },
    });
  };

  const columns = [
    {
      title: "Supplier",
      dataIndex: "name",
      key: "name",
      render: (v, r) => (
        <div>
          <Text strong>{v || "Unnamed"}</Text>
          {r.contactPerson ? (
            <div>
              <Text type="secondary" style={{ fontSize: 12 }}>
                {r.contactPerson}
              </Text>
            </div>
          ) : null}
        </div>
      ),
    },
    {
      title: "Specialty",
      dataIndex: "specialty",
      key: "specialty",
      render: (v) => <Tag color="geekblue">{v || "General"}</Tag>,
    },
    {
      title: "Contact",
      key: "contact",
      render: (_, r) => (
        <Space direction="vertical" size={2}>
          {r.phone ? (
            <Text>
              <PhoneOutlined /> {r.phone}
            </Text>
          ) : null}
          {r.email ? (
            <Text type="secondary">
              <MailOutlined /> {r.email}
            </Text>
          ) : (
            <Text type="secondary">—</Text>
          )}
        </Space>
      ),
    },
    {
      title: "Address",
      dataIndex: "address",
      key: "address",
      ellipsis: true,
      width: 220,
      render: (v) => v || "-",
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (v) => (
        <Tag color={(v || "Active") === "Active" ? "green" : "default"}>{v || "Active"}</Tag>
      ),
    },
    ...(canManage
      ? [
          {
            title: "Actions",
            key: "actions",
            width: 170,
            render: (_, record) => (
              <Space>
                <Button size="small" icon={<EditOutlined />} onClick={() => openEdit(record)}>
                  Edit
                </Button>
                <Button
                  size="small"
                  danger
                  icon={<DeleteOutlined />}
                  onClick={() => handleDelete(record)}
                >
                  Delete
                </Button>
              </Space>
            ),
          },
        ]
      : []),
  ];

  return (
    <div style={{ padding: 20 }}>
      <Row justify="space-between" align="middle" gutter={[12, 12]} style={{ marginBottom: 20 }}>
        <Col xs={24} sm={12}>
          <Title level={4} style={{ margin: 0 }}>
            Suppliers &amp; Vendors
          </Title>
          <Text type="secondary">Manage the workshop&apos;s parts and service suppliers</Text>
        </Col>
        {canManage && (
          <Col xs={24} sm={12} style={{ textAlign: "right" }}>
            <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
              Add Supplier
            </Button>
          </Col>
        )}
      </Row>

      <Row gutter={[12, 12]} style={{ marginBottom: 20 }}>
        <Col xs={8} md={6}>
          <Card>
            <Statistic title="Suppliers" value={stats.total} valueStyle={{ color: "#1677ff" }} />
          </Card>
        </Col>
        <Col xs={8} md={6}>
          <Card>
            <Statistic title="Active" value={stats.active} valueStyle={{ color: "#52c41a" }} />
          </Card>
        </Col>
        <Col xs={8} md={6}>
          <Card>
            <Statistic title="Inactive" value={stats.inactive} valueStyle={{ color: "#8c8c8c" }} />
          </Card>
        </Col>
        <Col xs={24} md={6}>
          <Card>
            <Statistic title="Specialties" value={new Set(suppliers.map((s) => s.specialty).filter(Boolean)).size} valueStyle={{ color: "#722ed1" }} />
          </Card>
        </Col>
      </Row>

      <Row justify="space-between" gutter={[12, 12]} style={{ marginBottom: 16 }}>
        <Col xs={24} md={12} lg={8}>
          <Search
            placeholder="Search supplier, contact or phone"
            allowClear
            onChange={(e) => setSearchText(e.target.value)}
            style={{ width: "100%" }}
          />
        </Col>
        <Col xs={24} md={12} lg={6}>
          <Select
            value={statusFilter}
            onChange={setStatusFilter}
            style={{ width: "100%" }}
            options={["All", ...SUPPLIER_STATUS].map((s) => ({ value: s, label: s }))}
          />
        </Col>
      </Row>

      <Card bodyStyle={{ padding: 0 }}>
        <Table
          rowKey="id"
          loading={loading}
          columns={columns}
          dataSource={filtered}
          scroll={{ x: "max-content" }}
          pagination={{ pageSize: 8, showSizeChanger: true }}
          locale={{
            emptyText: (
              <div style={{ padding: 24 }}>
                <Paragraph type="secondary">No suppliers recorded yet</Paragraph>
                {canManage && (
                  <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
                    Add your first supplier
                  </Button>
                )}
              </div>
            ),
          }}
        />
      </Card>

      <Modal
        title={editing ? "Edit Supplier" : "Add Supplier"}
        open={isModalOpen}
        onCancel={() => {
          setIsModalOpen(false);
          setEditing(null);
          form.resetFields();
        }}
        onOk={() => form.submit()}
        confirmLoading={saving}
        okText={editing ? "Save Changes" : "Add Supplier"}
        width={640}
      >
        <Form form={form} layout="vertical" onFinish={handleSave}>
          <Row gutter={12}>
            <Col xs={24} md={14}>
              <Form.Item name="name" label="Supplier Name" rules={[{ required: true, message: "Supplier name is required" }]}>
                <Input placeholder="e.g. Karachi Bearings Co." />
              </Form.Item>
            </Col>
            <Col xs={24} md={10}>
              <Form.Item name="contactPerson" label="Contact Person">
                <Input placeholder="Full name" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={12}>
            <Col xs={24} md={8}>
              <Form.Item name="phone" label="Phone">
                <Input placeholder="03xx-xxxxxxx" />
              </Form.Item>
            </Col>
            <Col xs={24} md={16}>
              <Form.Item name="email" label="Email" rules={[{ type: "email", message: "Enter a valid email" }]}>
                <Input placeholder="sales@example.com" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={12}>
            <Col xs={24} md={8}>
              <Form.Item name="specialty" label="Specialty">
                <Select options={SPECIALTIES.map((s) => ({ value: s, label: s }))} />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item name="status" label="Status">
                <Select options={SUPPLIER_STATUS.map((s) => ({ value: s, label: s }))} />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item name="address" label="Address">
            <Input.TextArea rows={2} placeholder="Shop / warehouse address" />
          </Form.Item>

          <Form.Item name="notes" label="Notes">
            <Input.TextArea rows={2} placeholder="Payment terms, lead times, etc." />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default Suppliers;
