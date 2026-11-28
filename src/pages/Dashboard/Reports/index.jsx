import { useEffect, useMemo, useState } from "react";
import { Typography, Row, Col, Card, Statistic, Spin, Select, Empty, Tag } from "antd";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { collection, onSnapshot } from "firebase/firestore";
import { firestore } from "@/config/firebase";

const { Title, Text } = Typography;

const COLORS = ["#1677ff", "#52c41a", "#faad14", "#cf1322", "#722ed1", "#13c2c2"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Reads orders, which live in localStorage rather than Firestore. */
const readOrders = () => {
  try {
    const raw = localStorage.getItem("workshop_orders");
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

/**
 * Tolerant date parser: handles ISO (YYYY-MM-DD), the workshop's
 * DD-MMM-YYYY project deadlines, timestamps and Date objects.
 * ISO strings are parsed as local dates so month bucketing never shifts.
 */
const parseDate = (raw) => {
  if (raw === null || raw === undefined || raw === "") return null;
  if (raw instanceof Date) return Number.isNaN(raw.getTime()) ? null : raw;

  if (typeof raw === "string") {
    const iso = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (iso) return new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));

    const dmy = raw.match(/^(\d{2})-([A-Za-z]{3})-(\d{4})$/);
    if (dmy) {
      const monthIndex = MONTHS.findIndex((m) => m.toLowerCase() === dmy[2].toLowerCase());
      if (monthIndex >= 0) return new Date(Number(dmy[3]), monthIndex, Number(dmy[1]));
    }
  }

  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d;
};

/** Buckets a list into the last `months` months. */
const buildTimeline = (items, months) => {
  const now = new Date();
  const buckets = [];
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    buckets.push({
      key: `${d.getFullYear()}-${d.getMonth()}`,
      month: MONTHS[d.getMonth()],
      orders: 0,
      revenue: 0,
    });
  }

  const index = Object.fromEntries(buckets.map((b) => [b.key, b]));

  items.forEach((item) => {
    const dt = parseDate(item.orderDate);
    if (!dt) return;
    const bucket = index[`${dt.getFullYear()}-${dt.getMonth()}`];
    if (!bucket) return;
    bucket.orders += 1;
    bucket.revenue += Number(item.totalAmount) || 0;
  });

  return buckets;
};

const Reports = () => {
  const [customers, setCustomers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [machines, setMachines] = useState([]);
  const [orders, setOrders] = useState(readOrders);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState(6);

  useEffect(() => {
    const unsubs = [
      onSnapshot(
        collection(firestore, "customers"),
        (snap) => {
          setCustomers(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
          setLoading(false);
        },
        (err) => {
          console.error("customers subscription failed:", err);
          setLoading(false);
        }
      ),
      onSnapshot(collection(firestore, "projects"), (snap) => {
        setProjects(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }),
      onSnapshot(collection(firestore, "machines"), (snap) => {
        setMachines(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }),
    ];

    // Orders live in localStorage, so pick up changes made in other tabs.
    const onStorage = (e) => {
      if (e.key === "workshop_orders") setOrders(readOrders());
    };
    window.addEventListener("storage", onStorage);

    return () => {
      unsubs.forEach((u) => u());
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const stats = useMemo(() => {
    const revenue = orders.reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0);
    const completed = orders.filter((o) => o.orderStatus === "Completed").length;
    const inProgress = orders.filter((o) => o.orderStatus === "In Progress").length;

    const profit = projects.reduce((sum, p) => {
      const value =
        p.profit !== undefined && p.profit !== null
          ? Number(p.profit)
          : Number(p.cost || 0) - Number(p.expense || 0);
      return sum + (Number.isFinite(value) ? value : 0);
    }, 0);

    return {
      revenue,
      completed,
      inProgress,
      openOrders: orders.length - completed,
      profit,
      lowStock: machines.filter((m) => String(m.status || "").toLowerCase() !== "active").length,
    };
  }, [orders, projects, machines]);

  const orderStatusData = useMemo(() => {
    const buckets = {};
    orders.forEach((o) => {
      const status = o.orderStatus || "Pending";
      buckets[status] = (buckets[status] || 0) + 1;
    });
    return Object.entries(buckets).map(([name, value]) => ({ name, value }));
  }, [orders]);

  const customerTypeData = useMemo(() => {
    const buckets = {};
    customers.forEach((c) => {
      const type = c.type || "Unspecified";
      buckets[type] = (buckets[type] || 0) + 1;
    });
    return Object.entries(buckets).map(([name, value]) => ({ name, value }));
  }, [customers]);

  const timeline = useMemo(() => buildTimeline(orders, range), [orders, range]);

  const topProjects = useMemo(
    () =>
      projects
        .map((p) => {
          const value =
            p.profit !== undefined && p.profit !== null
              ? Number(p.profit)
              : Number(p.cost || 0) - Number(p.expense || 0);
          return { name: p.projectName || "Untitled", profit: Number.isFinite(value) ? value : 0 };
        })
        .sort((a, b) => b.profit - a.profit)
        .slice(0, 6),
    [projects]
  );

  const empty = !loading && customers.length === 0 && projects.length === 0 && orders.length === 0;

  if (loading) {
    return (
      <div style={{ height: "60vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Spin size="large" />
      </div>
    );
  }

  return (
    <div style={{ padding: 20 }}>
      <Row
        justify="space-between"
        align="middle"
        gutter={[12, 12]}
        style={{ marginBottom: 20 }}
      >
        <Col xs={24} sm={12}>
          <Title level={4} style={{ margin: 0 }}>
            Reports &amp; Analytics
          </Title>
          <Text type="secondary">Workshop performance across orders, projects and customers</Text>
        </Col>
        <Col xs={24} sm={12} style={{ textAlign: "right" }}>
          <Select
            value={range}
            onChange={setRange}
            style={{ width: 160 }}
            options={[
              { value: 3, label: "Last 3 months" },
              { value: 6, label: "Last 6 months" },
              { value: 12, label: "Last 12 months" },
            ]}
          />
        </Col>
      </Row>

      {empty ? (
        <Card>
          <Empty description="No data yet — add customers, projects or orders to see analytics" />
        </Card>
      ) : (
        <>
          {/* KPI row */}
          <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
            <Col xs={12} md={6}>
              <Card>
                <Statistic
                  title="Total Revenue"
                  value={stats.revenue}
                  prefix="Rs."
                  precision={0}
                  valueStyle={{ color: "#1677ff" }}
                />
              </Card>
            </Col>
            <Col xs={12} md={6}>
              <Card>
                <Statistic
                  title="Project Profit"
                  value={stats.profit}
                  prefix="Rs."
                  precision={0}
                  valueStyle={{ color: stats.profit >= 0 ? "#52c41a" : "#cf1322" }}
                />
              </Card>
            </Col>
            <Col xs={12} md={6}>
              <Card>
                <Statistic
                  title="Orders Completed"
                  value={stats.completed}
                  suffix={`/ ${orders.length}`}
                  valueStyle={{ color: "#52c41a" }}
                />
              </Card>
            </Col>
            <Col xs={12} md={6}>
              <Card>
                <Statistic
                  title="In Progress"
                  value={stats.inProgress}
                  valueStyle={{ color: "#faad14" }}
                />
              </Card>
            </Col>
          </Row>

          <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
            <Col xs={24} lg={16}>
              <Card title="Revenue & Order Volume">
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={timeline}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis yAxisId="left" />
                    <YAxis yAxisId="right" orientation="right" />
                    <Tooltip />
                    <Legend />
                    <Bar yAxisId="left" dataKey="revenue" name="Revenue (Rs)" fill="#1677ff" />
                    <Line
                      yAxisId="right"
                      type="monotone"
                      dataKey="orders"
                      name="Orders"
                      stroke="#faad14"
                      strokeWidth={2}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </Card>
            </Col>

            <Col xs={24} lg={8}>
              <Card title="Order Status">
                {orderStatusData.length === 0 ? (
                  <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No orders" />
                ) : (
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={orderStatusData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={55}
                        outerRadius={90}
                        paddingAngle={3}
                      >
                        {orderStatusData.map((entry, i) => (
                          <Cell key={entry.name} fill={COLORS[i % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </Card>
            </Col>
          </Row>

          <Row gutter={[16, 16]}>
            <Col xs={24} lg={12}>
              <Card title="Top Projects by Profit">
                {topProjects.length === 0 ? (
                  <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No projects" />
                ) : (
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart data={topProjects} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" />
                      <YAxis type="category" dataKey="name" width={140} />
                      <Tooltip />
                      <Bar dataKey="profit" name="Profit (Rs)" fill="#52c41a" />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </Card>
            </Col>

            <Col xs={24} lg={12}>
              <Card
                title="Customers by Type"
                extra={<Tag color="blue">{customers.length} total</Tag>}
              >
                {customerTypeData.length === 0 ? (
                  <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No customers" />
                ) : (
                  <ResponsiveContainer width="100%" height={280}>
                    <PieChart>
                      <Pie
                        data={customerTypeData}
                        dataKey="value"
                        nameKey="name"
                        outerRadius={100}
                        label
                      >
                        {customerTypeData.map((entry, i) => (
                          <Cell key={entry.name} fill={COLORS[i % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </Card>
            </Col>
          </Row>
        </>
      )}
    </div>
  );
};

export default Reports;
