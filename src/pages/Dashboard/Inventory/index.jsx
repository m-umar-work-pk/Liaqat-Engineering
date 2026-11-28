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
  InputNumber,
} from "antd";
import { collection, onSnapshot, addDoc, updateDoc, doc } from "firebase/firestore";
import { firestore } from "@/config/firebase";
import { softDeleteFromFirestore } from "@/services/recyclebin";
import { useAuth } from "@/context/Auth";
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  WarningOutlined,
} from "@ant-design/icons";

const { Title, Text } = Typography;
const { Search } = Input;

const CATEGORIES = [
  "Electrical",
  "Mechanical",
  "Hardware",
  "Consumable",
  "Tools",
  "Raw Material",
  "Other",
];

const money = (n) => `Rs. ${Number(n || 0).toLocaleString()}`;

const stockColor = (qty, reorder) => {
  if (qty <= 0) return "red";
  if (qty <= (Number(reorder) || 0)) return "orange";
  return "green";
};

const stockLabel = (qty, reorder) => {
  if (qty <= 0) return "Out of Stock";
  if (qty <= (Number(reorder) || 0)) return "Low Stock";
  return "In Stock";
};

const Inventory = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchText, setSearchText] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);

  const [form] = Form.useForm();
  const { user, userData } = useAuth();
  const isAdmin = userData?.role === "Admin";
  const canManage = isAdmin || userData?.role === "Worker";

  useEffect(() => {
    const unsub = onSnapshot(
      collection(firestore, "inventory"),
      (snap) => {
        setItems(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setLoading(false);
      },
      (err) => {
        console.error("inventory subscription failed:", err);
        setLoading(false);
      }
    );
    return () => unsub();
  }, []);

  const stats = useMemo(() => {
    let lowStock = 0;
    let value = 0;
    items.forEach((it) => {
      const qty = Number(it.quantity) || 0;
      if (qty <= (Number(it.reorderLevel) || 0)) lowStock += 1;
      value += qty * (Number(it.unitPrice) || 0);
    });
    return { total: items.length, lowStock, value };
  }, [items]);

  const categories = useMemo(() => {
    const custom = items
      .map((i) => i.category)
      .filter((c) => c && !CATEGORIES.includes(c));
    return ["All", ...CATEGORIES, ...Array.from(new Set(custom))];
  }, [items]);

  const filtered = useMemo(() => {
    const search = searchText.toLowerCase();
    return items.filter((it) => {
      const matchesSearch =
        (it.name || "").toLowerCase().includes(search) ||
        (it.sku || "").toLowerCase().includes(search) ||
        (it.supplier || "").toLowerCase().includes(search);
      const matchesCategory = categoryFilter === "All" || it.category === categoryFilter;
      return matchesSearch && matchesCategory;
    });
  }, [items, searchText, categoryFilter]);

  const openCreate = () => {
    setEditing(null);
    form.resetFields();
    form.setFieldsValue({ category: "Other", quantity: 0, unitPrice: 0, reorderLevel: 0 });
    setIsModalOpen(true);
  };

  const openEdit = (record) => {
    setEditing(record);
    form.setFieldsValue({
      name: record.name,
      sku: record.sku,
      category: record.category,
      quantity: record.quantity,
      unitPrice: record.unitPrice,
      reorderLevel: record.reorderLevel,
      supplier: record.supplier,
      location: record.location,
    });
    setIsModalOpen(true);
  };

  const handleSave = async (values) => {
    setSaving(true);
    try {
      const payload = {
        name: values.name || "",
        sku: values.sku || "",
        category: values.category || "Other",
        quantity: Number(values.quantity) || 0,
        unitPrice: Number(values.unitPrice) || 0,
        reorderLevel: Number(values.reorderLevel) || 0,
        supplier: values.supplier || "",
        location: values.location || "",
        updatedAt: new Date().toISOString(),
      };

      if (editing) {
        await updateDoc(doc(firestore, "inventory", editing.id), payload);
        message.success("Item updated");
      } else {
        await addDoc(collection(firestore, "inventory"), {
          ...payload,
          createdAt: new Date().toISOString(),
          createdBy: user?.email || user?.uid || null,
        });
        message.success("Item added to inventory");
      }

      setIsModalOpen(false);
      form.resetFields();
      setEditing(null);
    } catch (err) {
      console.error(err);
      message.error("Failed to save item");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (record) => {
    if (!isAdmin) return message.error("Only Admins can delete inventory items.");
    Modal.confirm({
      title: "Move this item to the recycle bin?",
      okText: "Delete",
      okType: "danger",
      cancelText: "Cancel",
      onOk: async () => {
        try {
          await softDeleteFromFirestore("inventory", record.id, record, user?.email || user?.uid);
          message.success("Item moved to recycle bin");
        } catch (err) {
          console.error(err);
          message.error("Failed to delete item");
        }
      },
    });
  };

  const columns = [
    {
      title: "Item",
      dataIndex: "name",
      key: "name",
      render: (v, r) => (
        <div>
          <Text strong>{v || "Unnamed"}</Text>
          {r.sku ? (
            <div>
              <Text type="secondary" style={{ fontSize: 12 }}>
                SKU: {r.sku}
              </Text>
            </div>
          ) : null}
        </div>
      ),
    },
    {
      title: "Category",
      dataIndex: "category",
      key: "category",
      render: (v) => <Tag color="blue">{v || "Other"}</Tag>,
    },
    {
      title: "Stock",
      dataIndex: "quantity",
      key: "quantity",
      width: 150,
      render: (qty, r) => (
        <Space size={4}>
          <Text strong>{Number(qty) || 0}</Text>
          <Tag color={stockColor(Number(qty) || 0, r.reorderLevel)}>
            {stockLabel(Number(qty) || 0, r.reorderLevel)}
          </Tag>
        </Space>
      ),
    },
    {
      title: "Unit Price",
      dataIndex: "unitPrice",
      key: "unitPrice",
      render: (v) => money(v),
    },
    {
      title: "Stock Value",
      key: "value",
      render: (_, r) => money((Number(r.quantity) || 0) * (Number(r.unitPrice) || 0)),
    },
    { title: "Supplier", dataIndex: "supplier", key: "supplier", render: (v) => v || "-" },
    { title: "Location", dataIndex: "location", key: "location", render: (v) => v || "-" },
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
            Inventory &amp; Spare Parts
          </Title>
          <Text type="secondary">Track stock levels, pricing and reorder points</Text>
        </Col>
        {canManage && (
          <Col xs={24} sm={12} style={{ textAlign: "right" }}>
            <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
              Add Item
            </Button>
          </Col>
        )}
      </Row>

      <Row gutter={[12, 12]} style={{ marginBottom: 20 }}>
        <Col xs={12} md={6}>
          <Card>
            <Statistic title="Total Items" value={stats.total} valueStyle={{ color: "#1677ff" }} />
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card>
            <Statistic
              title="Low / Out of Stock"
              value={stats.lowStock}
              prefix={stats.lowStock > 0 ? <WarningOutlined /> : null}
              valueStyle={{ color: stats.lowStock > 0 ? "#cf1322" : "#52c41a" }}
            />
          </Card>
        </Col>
        <Col xs={24} md={12}>
          <Card>
            <Statistic title="Total Stock Value" value={stats.value} prefix="Rs." precision={0} valueStyle={{ color: "#52c41a" }} />
          </Card>
        </Col>
      </Row>

      <Row justify="space-between" gutter={[12, 12]} style={{ marginBottom: 16 }}>
        <Col xs={24} md={12} lg={8}>
          <Search
            placeholder="Search by name, SKU or supplier"
            allowClear
            onChange={(e) => setSearchText(e.target.value)}
            style={{ width: "100%" }}
          />
        </Col>
        <Col xs={24} md={12} lg={6}>
          <Select
            value={categoryFilter}
            onChange={setCategoryFilter}
            style={{ width: "100%" }}
            options={categories.map((c) => ({ value: c, label: c }))}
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
                <Text type="secondary">No inventory items yet</Text>
                {canManage && (
                  <div style={{ marginTop: 12 }}>
                    <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
                      Add your first item
                    </Button>
                  </div>
                )}
              </div>
            ),
          }}
        />
      </Card>

      <Modal
        title={editing ? "Edit Inventory Item" : "Add Inventory Item"}
        open={isModalOpen}
        onCancel={() => {
          setIsModalOpen(false);
          setEditing(null);
          form.resetFields();
        }}
        onOk={() => form.submit()}
        confirmLoading={saving}
        okText={editing ? "Save Changes" : "Add Item"}
        width={640}
      >
        <Form form={form} layout="vertical" onFinish={handleSave}>
          <Row gutter={12}>
            <Col xs={24} md={14}>
              <Form.Item name="name" label="Item Name" rules={[{ required: true, message: "Item name is required" }]}>
                <Input placeholder="e.g. Ball Bearing 6204" />
              </Form.Item>
            </Col>
            <Col xs={24} md={10}>
              <Form.Item name="sku" label="SKU / Part No.">
                <Input placeholder="e.g. BRG-6204" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={12}>
            <Col xs={24} md={8}>
              <Form.Item name="category" label="Category">
                <Select options={CATEGORIES.map((c) => ({ value: c, label: c }))} />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item name="quantity" label="Quantity">
                <InputNumber min={0} style={{ width: "100%" }} />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item name="reorderLevel" label="Reorder Level">
                <InputNumber min={0} style={{ width: "100%" }} />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={12}>
            <Col xs={24} md={8}>
              <Form.Item name="unitPrice" label="Unit Price (Rs)">
                <InputNumber min={0} style={{ width: "100%" }} />
              </Form.Item>
            </Col>
            <Col xs={24} md={16}>
              <Form.Item name="supplier" label="Supplier">
                <Input placeholder="Supplier / vendor name" />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item name="location" label="Storage Location">
            <Input placeholder="e.g. Rack A3, Store Room" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default Inventory;
