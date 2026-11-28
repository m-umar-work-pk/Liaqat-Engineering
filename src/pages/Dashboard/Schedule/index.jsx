import { useEffect, useMemo, useState } from "react";
import {
  Calendar,
  Card,
  Typography,
  Row,
  Col,
  Tag,
  List,
  Badge,
  Radio,
  Spin,
  Empty,
} from "antd";
import { collection, onSnapshot } from "firebase/firestore";
import dayjs from "dayjs";
import { firestore } from "@/config/firebase";

const { Title, Text } = Typography;

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const readOrders = () => {
  try {
    const raw = localStorage.getItem("workshop_orders");
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

/** Parses ISO (YYYY-MM-DD) and the workshop's DD-MMM-YYYY project deadlines. */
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

const dayKey = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const TYPE_META = {
  order: { label: "Order Deadline", color: "orange" },
  project: { label: "Project Deadline", color: "purple" },
};

const Schedule = () => {
  const [projects, setProjects] = useState([]);
  const [orders, setOrders] = useState(readOrders);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(() => dayjs());
  const [view, setView] = useState("all");

  useEffect(() => {
    const unsub = onSnapshot(
      collection(firestore, "projects"),
      (snap) => {
        setProjects(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setLoading(false);
      },
      (err) => {
        console.error("projects subscription failed:", err);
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

  const events = useMemo(() => {
    const list = [];

    orders.forEach((o) => {
      const dt = parseDate(o.dueDate);
      if (!dt) return;
      list.push({
        id: `order-${o.key || o.orderId}`,
        type: "order",
        title: o.title || o.orderId || "Order",
        subtitle: o.clientName || "",
        date: dt,
        status: o.orderStatus || "Pending",
      });
    });

    projects.forEach((p) => {
      const dt = parseDate(p.deadline);
      if (!dt) return;
      list.push({
        id: `project-${p.id}`,
        type: "project",
        title: p.projectName || "Project",
        subtitle: p.customerName || "",
        date: dt,
        status: p.status || "Pending",
      });
    });

    return list.sort((a, b) => a.date - b.date);
  }, [orders, projects]);

  const visibleEvents = useMemo(
    () => (view === "all" ? events : events.filter((e) => e.type === view)),
    [events, view]
  );

  const eventsByDay = useMemo(() => {
    const map = {};
    visibleEvents.forEach((e) => {
      const key = dayKey(e.date);
      if (!map[key]) map[key] = [];
      map[key].push(e);
    });
    return map;
  }, [visibleEvents]);

  const selectedEvents = eventsByDay[dayKey(selectedDate.toDate())] || [];

  const upcoming = useMemo(() => {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    return visibleEvents
      .filter((e) => e.date.getTime() >= startOfToday.getTime())
      .slice(0, 8);
  }, [visibleEvents]);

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
        style={{ marginBottom: 16 }}
      >
        <Col xs={24} sm={14}>
          <Title level={4} style={{ margin: 0 }}>
            Schedule
          </Title>
          <Text type="secondary">Order and project deadlines on one calendar</Text>
        </Col>
        <Col xs={24} sm={10} style={{ textAlign: "right" }}>
          <Radio.Group value={view} onChange={(e) => setView(e.target.value)} buttonStyle="solid">
            <Radio.Button value="all">All</Radio.Button>
            <Radio.Button value="order">Orders</Radio.Button>
            <Radio.Button value="project">Projects</Radio.Button>
          </Radio.Group>
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={16}>
          <Card bodyStyle={{ padding: 0 }}>
            <Calendar
              fullscreen
              value={selectedDate}
              onSelect={(date) => setSelectedDate(date)}
              dateCellRender={(date) => {
                const dayEvents = eventsByDay[dayKey(date.toDate())] || [];
                if (dayEvents.length === 0) return null;
                return (
                  <div style={{ display: "flex", flexDirection: "column", gap: 2, marginTop: 4 }}>
                    {dayEvents.slice(0, 2).map((e) => (
                      <Tag
                        key={e.id}
                        color={TYPE_META[e.type].color}
                        style={{ margin: 0, fontSize: 10, lineHeight: "16px", padding: "0 4px" }}
                      >
                        {e.title}
                      </Tag>
                    ))}
                    {dayEvents.length > 2 && (
                      <Text type="secondary" style={{ fontSize: 10 }}>
                        +{dayEvents.length - 2} more
                      </Text>
                    )}
                  </div>
                );
              }}
            />
          </Card>
        </Col>

        <Col xs={24} lg={8}>
          <Card
            title={`Upcoming (${upcoming.length})`}
            style={{ marginBottom: 16 }}
            bodyStyle={{ maxHeight: 320, overflow: "auto" }}
          >
            {upcoming.length === 0 ? (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No upcoming deadlines" />
            ) : (
              <List
                size="small"
                dataSource={upcoming}
                renderItem={(item) => (
                  <List.Item>
                    <List.Item.Meta
                      avatar={<Badge color={TYPE_META[item.type].color} />}
                      title={
                        <span>
                          {item.title}{" "}
                          <Tag color={TYPE_META[item.type].color} style={{ fontSize: 10 }}>
                            {TYPE_META[item.type].label}
                          </Tag>
                        </span>
                      }
                      description={
                        <>
                          <div>{dayjs(item.date).format("ddd, DD MMM YYYY")}</div>
                          {item.subtitle ? <Text type="secondary">{item.subtitle}</Text> : null}
                        </>
                      }
                    />
                  </List.Item>
                )}
              />
            )}
          </Card>

          <Card title={selectedDate.format("dddd, DD MMMM YYYY")}>
            {selectedEvents.length === 0 ? (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Nothing scheduled" />
            ) : (
              <List
                size="small"
                dataSource={selectedEvents}
                renderItem={(item) => (
                  <List.Item>
                    <List.Item.Meta
                      avatar={<Badge color={TYPE_META[item.type].color} />}
                      title={
                        <span>
                          {item.title} <Tag color={TYPE_META[item.type].color}>{item.status}</Tag>
                        </span>
                      }
                      description={TYPE_META[item.type].label + (item.subtitle ? ` · ${item.subtitle}` : "")}
                    />
                  </List.Item>
                )}
              />
            )}
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default Schedule;
