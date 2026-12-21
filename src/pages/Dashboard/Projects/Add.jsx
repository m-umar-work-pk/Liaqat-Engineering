import { useEffect, useState } from "react";
import {
  Form, Input, Button, Select, DatePicker, Row, Col, Card, Divider,
  Typography, Tag, message,
} from "antd";
import dayjs from "dayjs";
import api from "@/config/api";

const { Title, Text } = Typography;

const AddProject = () => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [customers, setCustomers] = useState([]);
  const [workers, setWorkers] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [assignedWorkers, setAssignedWorkers] = useState([]);
  const [cost, setCost] = useState(0);
  const [expense, setExpense] = useState(0);
  const [profit, setProfit] = useState(0);
  const [days, setDays] = useState(0);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [custRes, userRes] = await Promise.all([
          api.getCustomers(),
          api.getUsers()
        ]);
        const custData = custRes.data || custRes || [];
        const userData = userRes.data || userRes || [];
        setCustomers(Array.isArray(custData) ? custData.map(c => ({ id: c._id || c.id, ...c })) : []);
        setWorkers(Array.isArray(userData) ? userData.map(u => ({ id: u._id || u.id, ...u })).filter(u => u.role === "Worker") : []);
      } catch {
        message.error("Failed to load data");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleCustomer = (id) => {
    const c = customers.find((x) => x.id === id);
    setSelectedCustomer(c);
    form.setFieldsValue({
      customerId: id,
      customerName: c?.name || "",
      customerPhone: c?.phone || "",
      customerCNIC: c?.cnic || "",
      customerAddress: c?.address || "",
    });
  };

  const updateProfit = (c, e) => {
    const newCost = Number(c || 0);
    const newExpense = Number(e || 0);
    setCost(newCost);
    setExpense(newExpense);
    setProfit(newCost - newExpense);
  };

const handleDateChange = (date) => {
  if (date) {
    const today = dayjs().startOf('day');
    const deadline = dayjs(date).startOf('day');
    const diff = deadline.diff(today, 'day');
    setDays(diff >= 0 ? diff : 0);
  } else {
    setDays(0);
  }
};
  const onFinish = async (values) => {
    if (!selectedCustomer?.id) {
      message.warning("Please select a customer");
      return;
    }
    setLoading(true);
    
    const workersData = assignedWorkers.map(id => {
      const worker = workers.find(w => w.id === id);
      return { id: id, name: worker?.name || "Unknown" };
    });

    try {
      await api.createProject({
        projectName: values.projectName,
        customerId: selectedCustomer.id,
        customerName: selectedCustomer.name || values.customerName || "",
        customerPhone: selectedCustomer.phone || values.customerPhone || "",
        customerCNIC: selectedCustomer.cnic || values.customerCNIC || "",
        customerAddress: selectedCustomer.address || values.customerAddress || "",
        workers: workersData,
        cost,
        expense,
        profit,
        days,
        deadline: values.deadline ? dayjs(values.deadline).format("DD-MMM-YYYY") : "",
        status: values.status || "Pending",
        createdAt: new Date().toISOString(),
      });

      message.success("Project created successfully!");
      form.resetFields();
      setAssignedWorkers([]);
      setCost(0); setExpense(0); setProfit(0);
    } catch {
      message.error("Error creating project");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: '1400px', width: '100%', margin: '0 auto', padding: '0 16px', minHeight: '100vh' }}>
    <Row gutter={20}>
      <Col xs={24} md={16}>
        <Card title="➕ Add New Project" variant="borderless">
          <Form form={form} layout="vertical" onFinish={onFinish}>
            <Form.Item name="projectName" label="Project Name" rules={[{ required: true }]}>
              <Input placeholder="Enter project name" />
            </Form.Item>

            <Form.Item name="customerId" hidden><Input /></Form.Item>
            <Form.Item label="Customer" required>
              <Select onChange={handleCustomer} placeholder="Select customer" loading={loading} options={customers.map(c => ({ value: c.id, label: c.name }))} />
            </Form.Item>

            <Form.Item name="customerName" label="Name"><Input disabled /></Form.Item>
            <Form.Item name="customerPhone" label="Phone"><Input disabled /></Form.Item>
            <Form.Item name="customerCNIC" label="CNIC"><Input disabled /></Form.Item>
            <Form.Item name="customerAddress" label="Address"><Input disabled /></Form.Item>

            <Form.Item label="Assign Workers">
              <Select
                mode="multiple"
                placeholder="Select workers"
                onChange={setAssignedWorkers}
                loading={loading}
                options={workers.map(w => ({ value: w.id, label: w.name, status: w.status }))}
                optionRender={(option) => (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    {option.data.label}
                    <Tag color={option.data.status === "Busy" ? "red" : "green"}>
                      {option.data.status === "Busy" ? "Busy" : "Available"}
                    </Tag>
                  </div>
                )}
              />
            </Form.Item>

            <Form.Item name="status" label="Status">
              <Select options={[{ value: 'Pending', label: 'Pending' }, { value: 'Processing', label: 'Processing' }, { value: 'In Progress', label: 'In Progress' }, { value: 'Completed', label: 'Completed' }]} />
            </Form.Item>

            <Row gutter={16}>
              <Col xs={24} sm={12}><Form.Item label="Project Cost"><Input type="number" onChange={(e) => updateProfit(e.target.value, expense)} /></Form.Item></Col>
              <Col xs={24} sm={12}><Form.Item label="Project Expense"><Input type="number" onChange={(e) => updateProfit(cost, e.target.value)} /></Form.Item></Col>
            </Row>

            <Form.Item label="Deadline" name="deadline">
              <DatePicker format="DD-MMM-YYYY" style={{ width: '100%' }} onChange={handleDateChange}/>
            </Form.Item>

            <Button type="primary" htmlType="submit" loading={loading} block>Save Project</Button>
          </Form>
        </Card>
      </Col>
      <Col xs={24} md={8}>
        <Card
          style={{
            position: "sticky",
            top: 20,
            borderRadius: 10,
            boxShadow: "0 4px 15px rgba(0,0,0,0.1)"
          }}
        >
          <Title level={4}>📊 Project Summary</Title>
          <Divider />

          <div style={{ marginBottom: 15 }}>
            <Text type="secondary">Total Cost</Text>
            <div style={{ fontSize: '18px', fontWeight: 'bold' }}>Rs {cost}</div>
          </div>

          <div style={{ marginBottom: 15 }}>
            <Text type="secondary">Total Expense</Text>
            <div style={{ fontSize: '18px', fontWeight: 'bold' }}>Rs {expense}</div>
          </div>

          <Divider />

          <div style={{ marginTop: 12 }}>
            <Text strong>Net Profit</Text>
            <Title
              level={3}
              style={{ 
                margin: '5px 0 0 0', 
                color: profit >= 0 ? "#52c41a" : "#ff4d4f" 
              }}
            >
              Rs {profit}
            </Title>
          </div>
          <div style={{ marginTop: 12 }}>
            <Text strong>Working Days</Text>
            <Title
              level={3}
              style={{ 
                margin: '5px 0 0 0', 
                color: days >= 0 ? "#f1de0a" : "#ff4d4f" 
              }}
            >
              {days} Days
            </Title>
          </div>
        </Card>
      </Col>
    </Row>
    </div>
  );
};

export default AddProject;