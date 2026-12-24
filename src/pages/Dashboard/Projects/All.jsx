import { useEffect, useState } from "react";
import {
  Table, Button, Space, Typography, message, Modal, Form, Input, Select, DatePicker, Row, Col, Tag, Statistic, Card
} from "antd";
import { EditOutlined, DeleteOutlined, SearchOutlined, ExclamationCircleFilled, ClockCircleOutlined, SyncOutlined, CheckCircleOutlined, FolderOpenOutlined } from "@ant-design/icons";
import api from "@/config/api";
import { useAuth } from "@/context/Auth";
import dayjs from "dayjs";

const { Text, Title } = Typography;
const { confirm } = Modal;

const AllProjects = () => {
  const { userData } = useAuth();
  const [projects, setProjects] = useState([]);
  const [workers, setWorkers] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [searchText, setSearchText] = useState("");
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [globalStats, setGlobalStats] = useState({ totalProjects: 0, completedProjects: 0, pendingProjects: 0, inProgressProjects: 0 });
  const [form] = Form.useForm();

  const isAdmin = userData?.role === "Admin";

  useEffect(() => {
    const initData = async () => {
      const [custRes, workRes] = await Promise.all([
        api.getCustomers(),
        api.getUsers()
      ]);
      const custData = custRes.data || custRes || [];
      const workData = workRes.data || workRes || [];
      setCustomers(Array.isArray(custData) ? custData.map(d => ({ id: d._id || d.id, ...d })) : []);
      setWorkers(Array.isArray(workData) ? workData.map(d => ({ id: d._id || d.id, ...d })).filter(u => u.role === "Worker") : []);
    };
    initData();
  }, []);

  useEffect(() => {
    let intervalId;
    const fetchProjects = async () => {
      try {
        const res = await api.getProjects();
        const projectsData = (res.data || res || []).map(d => ({ id: d._id || d.id, ...d }));
        setProjects(projectsData);
      } catch (err) {
        console.error('Failed to fetch projects:', err);
      }
    };
    fetchProjects();
    intervalId = setInterval(fetchProjects, 10000);
    return () => clearInterval(intervalId);
  }, []);

  const fetchStats = async () => {
    try {
      const statsRes = await api.getProjectStats();
      setGlobalStats({
        totalProjects: statsRes.totalProjects || 0,
        completedProjects: statsRes.completedProjects || 0,
        pendingProjects: statsRes.pendingProjects || 0,
        inProgressProjects: statsRes.inProgressProjects || 0,
      });
    } catch (err) {
      console.error('Failed to fetch stats from database:', err);
    }
  };

  useEffect(() => {
    // fetchStats updates state after an await; call it via an effect-local
    // callback so the initial fetch is treated as async work.
    const poll = () => {
      fetchStats();
    };
    poll();
    const intervalId = setInterval(poll, 10000);
    return () => clearInterval(intervalId);
  }, []);

  const filteredProjects = projects.filter((p) =>
    p.projectName?.toLowerCase().includes(searchText.toLowerCase()) ||
    p.customerName?.toLowerCase().includes(searchText.toLowerCase())
  );

  const pendingCount = globalStats.pendingProjects;
  const inProgressCount = globalStats.inProgressProjects;
  const completedCount = globalStats.completedProjects;
  const totalCount = globalStats.totalProjects;

  const handleEdit = (record) => {
    setEditingProject(record);
    form.setFieldsValue({
      ...record,
      workers: (record.workers || []).map(w => w.id || w._id || w),
      deadline: record.deadline ? dayjs(record.deadline, "DD-MMM-YYYY") : null,
    });
    setIsModalVisible(true);
  };

  const handleCustomerChange = (id) => {
    const c = customers.find(x => x.id === id);
    form.setFieldsValue({ customerName: c?.name || "" });
  };

  const handleUpdate = async (values) => {
    try {
      const cost = Number(values.cost || 0);
      const expense = Number(values.expense || 0);
      const cust = customers.find(c => c.id === values.customerId);
      let newDays = 0;
      if (values.deadline) {
        const today = dayjs().startOf('day');
        const deadline = dayjs(values.deadline).startOf('day');
        newDays = deadline.diff(today, 'day');
        if (newDays < 0) newDays = 0;
      }
      await api.updateProject(editingProject.id, {
        ...values,
        customerName: cust?.name || values.customerName || "",
        profit: cost - expense,
        days: newDays,
        deadline: values.deadline ? values.deadline.format("DD-MMM-YYYY") : "",
        workers: (values.workers || []).map(wId => {
          const w = workers.find(x => x.id === wId);
          return { id: wId, name: w?.name || "Unknown" };
        }),
      });
      message.success("Project updated successfully");
      setIsModalVisible(false);
    } catch {
      message.error("Failed to update project");
    }
  };

  const handleDelete = (record) => {
    confirm({
      title: "Delete this project?",
      icon: <ExclamationCircleFilled />,
      okText: "Yes",
      cancelText: "No",
      okType: "danger",
      onOk: async () => {
        try {
          await api.addToRecycleBin({
            originalCollection: "projects",
            originalId: record.id,
            data: record,
            type: "project",
            deletedAt: new Date().toISOString(),
            deletedByName: userData?.name,
            deletedByEmail: userData?.email,
          });
          await api.deleteProject(record.id);
          setProjects(prev => prev.filter(p => p.id !== record.id));
          message.success("Project moved to recycle bin");
        } catch (error) {
          console.error(error);
          message.error("Failed to delete project");
        }
      },
    });
  };

  const handleStatusChange = async (record, newStatus) => {
    try {
      await api.updateProject(record.id, { ...record, status: newStatus });
      setProjects(prev => prev.map(p => p.id === record.id ? { ...p, status: newStatus } : p));
      message.success("Status updated successfully");
      fetchStats();
    } catch {
      message.error("Failed to update status");
    }
  };

  const columns = [
    { title: "Project Name", dataIndex: "projectName", key: "projectName" },
    { title: "Customer", dataIndex: "customerName", key: "customerName" },
    { title: "Deadline", dataIndex: "deadline", key: "deadline" },
    {
      title: "Days Left",
      dataIndex: "days",
      key: "days",
      render: (days) => {
        const color = days === 0 ? "red" : days <= 7 ? "orange" : "green";
        return <Text strong style={{ color }}>{days} Days</Text>;
      }
    },
    {
      title: "Workers",
      dataIndex: "workers",
      key: "workers",
      // Workers are stored as [{id, name}] by the Add page and as plain ids by
      // older records — handle both so the cell is never blank.
      render: (workerEntries) => {
        if (!Array.isArray(workerEntries) || workerEntries.length === 0) return "None";
        const names = workerEntries
          .map((entry) => {
            const id = entry && typeof entry === "object" ? entry.id : entry;
            const known = workers.find((w) => w.id === id);
            return entry && typeof entry === "object"
              ? (entry.name || known?.name)
              : known?.name;
          })
          .filter(Boolean);
        return names.length ? names.join(", ") : "None";
      }
    },
    {
      title: "Profit",
      key: "profit",
      render: (_, r) => {
        const p = Number(r.cost || 0) - Number(r.expense || 0);
        return <Text strong style={{ color: p >= 0 ? "green" : "red" }}>Rs {p.toLocaleString()}</Text>;
      }
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (s, record) => isAdmin ? (
        <Select
          value={s}
          onChange={(val) => handleStatusChange(record, val)}
          style={{ width: 130 }}
          options={[
            { value: 'Pending', label: 'Pending' },
            { value: 'In Progress', label: 'In Progress' },
            { value: 'Completed', label: 'Completed' },
          ]}
        />
      ) : (
        <Tag color={s === "Completed" ? "green" : s === "In Progress" || s === "Processing"? "blue" : "orange"}>{s}</Tag>
      )
    },
    ...(isAdmin ? [{
      title: "Actions",
      key: "actions",
      render: (_, record) => (
        <Space>
          <Button icon={<EditOutlined />} type="primary" onClick={() => handleEdit(record)}>Edit</Button>
          <Button danger icon={<DeleteOutlined />} onClick={() => handleDelete(record)}>Delete</Button>
        </Space>
      )
    }] : []),
  ];

  return (
    <div style={{ padding: 20, maxWidth: '1400px', width: '100%', margin: '0 auto', minHeight: '100vh' }}>
      <Row justify="space-between" align="middle" gutter={[16, 16]} style={{ marginBottom: 20 }}>
        <Col xs={24} sm={16}><Title level={3}>Projects</Title></Col>
        <Col xs={24} sm={8}>
          <Input
            placeholder="Search by name or customer"
            prefix={<SearchOutlined />}
            onChange={(e) => setSearchText(e.target.value)}
            allowClear
            style={{ width: '100%' }}
          />
        </Col>
      </Row>
      <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
        <Col xs={12} sm={6}><Card bordered={false} style={{ borderRadius: 8 }}><Statistic title="Total Projects" value={totalCount} prefix={<FolderOpenOutlined />} valueStyle={{ color: '#001529' }} /></Card></Col>
        <Col xs={12} sm={6}><Card bordered={false} style={{ borderRadius: 8 }}><Statistic title="Pending" value={pendingCount} prefix={<ClockCircleOutlined />} valueStyle={{ color: '#fa8c16' }} /></Card></Col>
        <Col xs={12} sm={6}><Card bordered={false} style={{ borderRadius: 8 }}><Statistic title="In Progress" value={inProgressCount} prefix={<SyncOutlined />} valueStyle={{ color: '#1890ff' }} /></Card></Col>
        <Col xs={12} sm={6}><Card bordered={false} style={{ borderRadius: 8 }}><Statistic title="Completed" value={completedCount} prefix={<CheckCircleOutlined />} valueStyle={{ color: '#52c41a' }} /></Card></Col>
      </Row>

      <Table rowKey="id" dataSource={filteredProjects} columns={columns} scroll={{ x: 'max-content' }} pagination={{ pageSize: 10, showTotal: (t) => `${t} projects` }} />

      <Modal title="Edit Project" open={isModalVisible} onCancel={() => setIsModalVisible(false)} footer={null} width={700}>
        <Form form={form} layout="vertical" onFinish={handleUpdate}>
          <Form.Item name="projectName" label="Project Name"><Input /></Form.Item>
          <Form.Item name="customerName" hidden><Input /></Form.Item>
          <Row gutter={16}>
            <Col xs={24} sm={12}><Form.Item name="customerId" label="Customer"><Select options={customers.map(c => ({ value: c.id, label: c.name }))} onChange={handleCustomerChange} /></Form.Item></Col>
            <Col xs={24} sm={12}><Form.Item name="status" label="Status"><Select options={[{ value: 'Pending', label: 'Pending' }, { value: 'In Progress', label: 'In Progress' }, { value: 'Completed', label: 'Completed' }]} /></Form.Item></Col>
          </Row>
          <Form.Item name="workers" label="Workers">
            <Select mode="multiple" options={workers.map(w => ({ value: w.id, label: w.name }))} />
          </Form.Item>
          <Row gutter={[16, 16]}>
            <Col xs={24} sm={8}><Form.Item name="cost" label="Cost"><Input type="number" /></Form.Item></Col>
            <Col xs={24} sm={8}><Form.Item name="expense" label="Expense"><Input type="number" /></Form.Item></Col>
            <Col xs={24} sm={8}><Form.Item name="deadline" label="Deadline"><DatePicker format="DD-MMM-YYYY" style={{ width: '100%' }} /></Form.Item></Col>
          </Row>
          <Button type="primary" htmlType="submit" block>Save Changes</Button>
        </Form>
      </Modal>
    </div>
  );
};

export default AllProjects;
