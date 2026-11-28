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
  DatePicker,
  Divider,
} from "antd";
import { collection, onSnapshot, addDoc, updateDoc, doc } from "firebase/firestore";
import { jsPDF } from "jspdf";
import dayjs from "dayjs";
import { firestore } from "@/config/firebase";
import { softDeleteFromFirestore } from "@/services/recyclebin";
import { useAuth } from "@/context/Auth";
import {
  PlusOutlined,
  DeleteOutlined,
  EyeOutlined,
  CheckCircleOutlined,
  FilePdfOutlined,
} from "@ant-design/icons";

const { Title, Text } = Typography;
const { Search } = Input;

const STATUS_COLOR = { Paid: "green", Unpaid: "orange", Draft: "default" };

const readOrders = () => {
  try {
    const raw = localStorage.getItem("workshop_orders");
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

const money = (n) => `Rs. ${Number(n || 0).toLocaleString()}`;

/** Line-item totals for an invoice record. */
const computeTotals = (inv) => {
  const subtotal = (inv.items || []).reduce(
    (sum, it) => sum + (Number(it.qty) || 0) * (Number(it.rate) || 0),
    0
  );
  const discount = Number(inv.discount) || 0;
  const tax = ((subtotal - discount) * (Number(inv.taxRate) || 0)) / 100;
  return { subtotal, discount, tax, total: Math.max(0, subtotal - discount + tax) };
};

const Invoices = () => {
  const [invoices, setInvoices] = useState([]);
  const [orders, setOrders] = useState(readOrders);
  const [loading, setLoading] = useState(true);
  const [searchText, setSearchText] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [preview, setPreview] = useState(null);
  const [saving, setSaving] = useState(false);

  const [form] = Form.useForm();
  const { user, userData } = useAuth();
  const isAdmin = userData?.role === "Admin";

  useEffect(() => {
    const unsub = onSnapshot(
      collection(firestore, "invoices"),
      (snap) => {
        setInvoices(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setLoading(false);
      },
      (err) => {
        console.error("invoices subscription failed:", err);
        setLoading(false);
      }
    );

    const onStorage = (e) => {
      if (e.key === "workshop_orders") setOrders(readOrders());
    };
    window.addEventListener("storage", onStorage);

    return () => {
      unsub();
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const stats = useMemo(() => {
    let paid = 0;
    let outstanding = 0;
    let billed = 0;
    invoices.forEach((inv) => {
      const { total } = computeTotals(inv);
      billed += total;
      if (inv.status === "Paid") paid += total;
      else outstanding += total;
    });
    return { billed, paid, outstanding };
  }, [invoices]);

  const filtered = useMemo(() => {
    const search = searchText.toLowerCase();
    return invoices.filter((inv) => {
      const matchesSearch =
        (inv.invoiceNumber || "").toLowerCase().includes(search) ||
        (inv.clientName || "").toLowerCase().includes(search);
      const matchesStatus = statusFilter === "All" || inv.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [invoices, searchText, statusFilter]);

  const handleCreate = async (values) => {
    setSaving(true);
    try {
      const items = (values.items || []).map((it) => ({
        description: it.description || "",
        qty: Number(it.qty) || 0,
        rate: Number(it.rate) || 0,
      }));

      const stamp = dayjs().format("YYYYMMDD");
      const sequence = String(invoices.length + 1).padStart(3, "0");

      await addDoc(collection(firestore, "invoices"), {
        invoiceNumber: `INV-${stamp}-${sequence}`,
        clientName: values.clientName || "",
        orderId: values.orderId || null,
        items,
        discount: Number(values.discount) || 0,
        taxRate: Number(values.taxRate) || 0,
        dueDate: values.dueDate ? values.dueDate.format("YYYY-MM-DD") : null,
        status: values.status || "Unpaid",
        createdAt: new Date().toISOString(),
        createdBy: user?.email || user?.uid || null,
      });

      message.success("Invoice created");
      setIsCreateOpen(false);
      form.resetFields();
    } catch (err) {
      console.error(err);
      message.error("Failed to create invoice");
    } finally {
      setSaving(false);
    }
  };

  const togglePaid = async (record) => {
    const next = record.status === "Paid" ? "Unpaid" : "Paid";
    try {
      await updateDoc(doc(firestore, "invoices", record.id), { status: next });
      message.success(`Invoice marked ${next}`);
    } catch (err) {
      console.error(err);
      message.error("Failed to update invoice");
    }
  };

  const handleDelete = (record) => {
    Modal.confirm({
      title: "Move this invoice to the recycle bin?",
      okText: "Delete",
      okType: "danger",
      cancelText: "Cancel",
      onOk: async () => {
        try {
          await softDeleteFromFirestore("invoices", record.id, record, user?.email || user?.uid);
          message.success("Invoice moved to recycle bin");
        } catch (err) {
          console.error(err);
          message.error("Failed to delete invoice");
        }
      },
    });
  };

  const downloadPdf = (inv) => {
    const { subtotal, discount, tax, total } = computeTotals(inv);
    const docPdf = new jsPDF({ unit: "pt", format: "a4" });

    docPdf.setFont("helvetica", "bold");
    docPdf.setFontSize(20);
    docPdf.text("Liaqat Engineering Works", 40, 56);

    docPdf.setFont("helvetica", "normal");
    docPdf.setFontSize(10);
    docPdf.text("Workshop Invoice", 40, 74);

    docPdf.setFont("helvetica", "bold");
    docPdf.setFontSize(12);
    docPdf.text(`Invoice: ${inv.invoiceNumber || "-"}`, 400, 56);
    docPdf.setFont("helvetica", "normal");
    docPdf.setFontSize(10);
    docPdf.text(`Status: ${inv.status || "Unpaid"}`, 400, 72);
    docPdf.text(`Issued: ${inv.createdAt ? dayjs(inv.createdAt).format("DD-MMM-YYYY") : "-"}`, 400, 86);
    docPdf.text(`Due: ${inv.dueDate ? dayjs(inv.dueDate).format("DD-MMM-YYYY") : "-"}`, 400, 100);

    docPdf.setDrawColor(200);
    docPdf.line(40, 112, 555, 112);

    docPdf.setFont("helvetica", "bold");
    docPdf.text("Bill To", 40, 136);
    docPdf.setFont("helvetica", "normal");
    docPdf.text(inv.clientName || "-", 40, 152);

    let y = 186;
    docPdf.setFont("helvetica", "bold");
    docPdf.text("Description", 40, y);
    docPdf.text("Qty", 330, y);
    docPdf.text("Rate", 400, y);
    docPdf.text("Amount", 480, y);
    y += 8;
    docPdf.line(40, y, 555, y);

    docPdf.setFont("helvetica", "normal");
    (inv.items || []).forEach((it) => {
      y += 18;
      const label = String(it.description || "-").slice(0, 45);
      docPdf.text(label, 40, y);
      docPdf.text(String(it.qty ?? 0), 330, y);
      docPdf.text(Number(it.rate || 0).toLocaleString(), 400, y);
      docPdf.text(((Number(it.qty) || 0) * (Number(it.rate) || 0)).toLocaleString(), 480, y);
    });

    y += 26;
    docPdf.line(330, y - 14, 555, y - 14);
    docPdf.text("Subtotal", 400, y);
    docPdf.text(subtotal.toLocaleString(), 480, y);
    y += 16;
    docPdf.text("Discount", 400, y);
    docPdf.text(`-${discount.toLocaleString()}`, 480, y);
    y += 16;
    docPdf.text(`Tax (${Number(inv.taxRate) || 0}%)`, 400, y);
    docPdf.text(tax.toLocaleString(), 480, y);
    y += 20;
    docPdf.setFont("helvetica", "bold");
    docPdf.setFontSize(12);
    docPdf.text("Total", 400, y);
    docPdf.text(total.toLocaleString(), 480, y);

    docPdf.setFont("helvetica", "normal");
    docPdf.setFontSize(9);
    docPdf.setTextColor(120);
    docPdf.text("Thank you for your business.", 40, 780);

    docPdf.save(`${inv.invoiceNumber || "invoice"}.pdf`);
  };

  const columns = [
    {
      title: "Invoice",
      dataIndex: "invoiceNumber",
      key: "invoiceNumber",
      render: (v) => <Text code>{v || "-"}</Text>,
    },
    { title: "Client", dataIndex: "clientName", key: "clientName", render: (v) => v || "-" },
    {
      title: "Amount",
      key: "amount",
      render: (_, r) => <Text strong>{money(computeTotals(r).total)}</Text>,
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (s) => <Tag color={STATUS_COLOR[s] || "default"}>{s || "Unpaid"}</Tag>,
    },
    {
      title: "Due Date",
      dataIndex: "dueDate",
      key: "dueDate",
      render: (v) => (v ? dayjs(v).format("DD-MMM-YYYY") : "-"),
    },
    {
      title: "Actions",
      key: "actions",
      render: (_, record) => (
        <Space wrap>
          <Button size="small" icon={<EyeOutlined />} onClick={() => setPreview(record)}>
            View
          </Button>
          <Button
            size="small"
            icon={<FilePdfOutlined />}
            onClick={() => downloadPdf(record)}
          >
            PDF
          </Button>
          {isAdmin && (
            <>
              <Button
                size="small"
                type={record.status === "Paid" ? "default" : "primary"}
                icon={<CheckCircleOutlined />}
                onClick={() => togglePaid(record)}
              >
                {record.status === "Paid" ? "Unpay" : "Mark Paid"}
              </Button>
              <Button size="small" danger icon={<DeleteOutlined />} onClick={() => handleDelete(record)}>
                Delete
              </Button>
            </>
          )}
        </Space>
      ),
    },
  ];

  const previewTotals = preview ? computeTotals(preview) : null;

  return (
    <div style={{ padding: 20 }}>
      <Row justify="space-between" align="middle" gutter={[12, 12]} style={{ marginBottom: 20 }}>
        <Col xs={24} sm={12}>
          <Title level={4} style={{ margin: 0 }}>
            Invoices &amp; Billing
          </Title>
          <Text type="secondary">Create, track and export client invoices</Text>
        </Col>
        {isAdmin && (
          <Col xs={24} sm={12} style={{ textAlign: "right" }}>
            <Button type="primary" icon={<PlusOutlined />} onClick={() => setIsCreateOpen(true)}>
              New Invoice
            </Button>
          </Col>
        )}
      </Row>

      <Row gutter={[12, 12]} style={{ marginBottom: 20 }}>
        <Col xs={12} md={8}>
          <Card>
            <Statistic title="Total Billed" value={stats.billed} prefix="Rs." precision={0} valueStyle={{ color: "#1677ff" }} />
          </Card>
        </Col>
        <Col xs={12} md={8}>
          <Card>
            <Statistic title="Collected" value={stats.paid} prefix="Rs." precision={0} valueStyle={{ color: "#52c41a" }} />
          </Card>
        </Col>
        <Col xs={12} md={8}>
          <Card>
            <Statistic title="Outstanding" value={stats.outstanding} prefix="Rs." precision={0} valueStyle={{ color: "#faad14" }} />
          </Card>
        </Col>
      </Row>

      <Row justify="space-between" gutter={[12, 12]} style={{ marginBottom: 16 }}>
        <Col xs={24} md={12} lg={8}>
          <Search
            placeholder="Search invoice or client"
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
            options={["All", "Paid", "Unpaid", "Draft"].map((s) => ({ value: s, label: s }))}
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
          locale={{ emptyText: "No invoices yet" }}
        />
      </Card>

      {/* Create invoice */}
      <Modal
        title="New Invoice"
        open={isCreateOpen}
        onCancel={() => {
          setIsCreateOpen(false);
          form.resetFields();
        }}
        onOk={() => form.submit()}
        confirmLoading={saving}
        width={760}
        okText="Create Invoice"
      >
        <Form form={form} layout="vertical" onFinish={handleCreate} initialValues={{ items: [{}], taxRate: 0, discount: 0, status: "Unpaid" }}>
          <Row gutter={12}>
            <Col xs={24} md={12}>
              <Form.Item name="clientName" label="Client Name" rules={[{ required: true, message: "Client name is required" }]}>
                <Input placeholder="Client / company name" />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="orderId" label="Link to Order (optional)">
                <Select
                  allowClear
                  placeholder="Select an order"
                  options={orders.map((o) => ({
                    value: o.key,
                    label: `${o.orderId || o.key} — ${o.title || "Untitled"}`,
                  }))}
                  onChange={(key) => {
                    const order = orders.find((o) => o.key === key);
                    if (order) {
                      form.setFieldsValue({
                        clientName: order.clientName || form.getFieldValue("clientName"),
                      });
                    }
                  }}
                />
              </Form.Item>
            </Col>
          </Row>

          <Divider orientation="left" plain>
            Line Items
          </Divider>

          <Form.List name="items">
            {(fields, { add, remove }) => (
              <>
                {fields.map((field) => (
                  <Row key={field.key} gutter={8} align="middle">
                    <Col flex="auto">
                      <Form.Item
                        name={[field.name, "description"]}
                        rules={[{ required: true, message: "Description required" }]}
                        style={{ marginBottom: 8 }}
                      >
                        <Input placeholder="Description of work / part" />
                      </Form.Item>
                    </Col>
                    <Col width={90}>
                      <Form.Item name={[field.name, "qty"]} initialValue={1} style={{ marginBottom: 8 }}>
                        <InputNumber min={1} placeholder="Qty" style={{ width: "100%" }} />
                      </Form.Item>
                    </Col>
                    <Col width={130}>
                      <Form.Item name={[field.name, "rate"]} initialValue={0} style={{ marginBottom: 8 }}>
                        <InputNumber min={0} placeholder="Rate" style={{ width: "100%" }} />
                      </Form.Item>
                    </Col>
                    <Col>
                      <Button type="text" danger icon={<DeleteOutlined />} onClick={() => remove(field.name)} />
                    </Col>
                  </Row>
                ))}
                <Form.Item>
                  <Button type="dashed" block icon={<PlusOutlined />} onClick={() => add()}>
                    Add line item
                  </Button>
                </Form.Item>
              </>
            )}
          </Form.List>

          <Row gutter={12}>
            <Col xs={12} md={6}>
              <Form.Item name="discount" label="Discount (Rs)">
                <InputNumber min={0} style={{ width: "100%" }} />
              </Form.Item>
            </Col>
            <Col xs={12} md={6}>
              <Form.Item name="taxRate" label="Tax (%)">
                <InputNumber min={0} max={100} style={{ width: "100%" }} />
              </Form.Item>
            </Col>
            <Col xs={12} md={6}>
              <Form.Item name="dueDate" label="Due Date">
                <DatePicker style={{ width: "100%" }} />
              </Form.Item>
            </Col>
            <Col xs={12} md={6}>
              <Form.Item name="status" label="Status">
                <Select
                  options={[
                    { value: "Draft", label: "Draft" },
                    { value: "Unpaid", label: "Unpaid" },
                    { value: "Paid", label: "Paid" },
                  ]}
                />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>

      {/* Preview */}
      <Modal
        title={preview?.invoiceNumber || "Invoice"}
        open={!!preview}
        onCancel={() => setPreview(null)}
        width={640}
        footer={[
          <Button key="close" onClick={() => setPreview(null)}>
            Close
          </Button>,
          <Button key="pdf" type="primary" icon={<FilePdfOutlined />} onClick={() => downloadPdf(preview)}>
            Download PDF
          </Button>,
        ]}
      >
        {preview && (
          <div>
            <Row justify="space-between">
              <Col>
                <Text strong style={{ fontSize: 16 }}>
                  Liaqat Engineering Works
                </Text>
                <div>
                  <Text type="secondary">Bill To</Text>
                </div>
                <Text>{preview.clientName || "-"}</Text>
              </Col>
              <Col style={{ textAlign: "right" }}>
                <div>
                  <Text type="secondary">Issued </Text>
                  <Text>{preview.createdAt ? dayjs(preview.createdAt).format("DD-MMM-YYYY") : "-"}</Text>
                </div>
                <div>
                  <Text type="secondary">Due </Text>
                  <Text>{preview.dueDate ? dayjs(preview.dueDate).format("DD-MMM-YYYY") : "-"}</Text>
                </div>
                <Tag color={STATUS_COLOR[preview.status] || "default"}>{preview.status || "Unpaid"}</Tag>
              </Col>
            </Row>

            <Divider />

            <Table
              size="small"
              rowKey={(_, i) => String(i)}
              pagination={false}
              dataSource={preview.items || []}
              columns={[
                { title: "Description", dataIndex: "description" },
                { title: "Qty", dataIndex: "qty", width: 70 },
                { title: "Rate", dataIndex: "rate", width: 110, render: (v) => money(v) },
                {
                  title: "Amount",
                  key: "amount",
                  width: 120,
                  render: (_, it) => money((Number(it.qty) || 0) * (Number(it.rate) || 0)),
                },
              ]}
            />

            <div style={{ textAlign: "right", marginTop: 16 }}>
              <div>
                <Text type="secondary">Subtotal: </Text>
                <Text>{money(previewTotals.subtotal)}</Text>
              </div>
              <div>
                <Text type="secondary">Discount: </Text>
                <Text>-{money(previewTotals.discount)}</Text>
              </div>
              <div>
                <Text type="secondary">Tax ({Number(preview.taxRate) || 0}%): </Text>
                <Text>{money(previewTotals.tax)}</Text>
              </div>
              <Title level={5} style={{ margin: "8px 0 0" }}>
                Total: {money(previewTotals.total)}
              </Title>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default Invoices;
