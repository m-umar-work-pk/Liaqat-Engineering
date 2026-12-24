import { useState, useEffect } from "react";
import { Card, Form, Input, Button, Select, DatePicker, message, Row, Col, Spin, Typography } from "antd";
import { useNavigate, useParams } from "react-router-dom";
import dayjs from "dayjs";
import api from '@/config/api';

const { Title } = Typography;

const EditProject = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm();
  const navigate = useNavigate();
  const { id } = useParams();
  const [customers, setCustomers] = useState([]);
  const [workers, setWorkers] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [projectsRes, custRes, workRes] = await Promise.all([
          api.getProjects(),
          api.getCustomers(),
          api.getUsers()
        ]);
        const projects = projectsRes.data || projectsRes || [];
        const project = projects.find(p => (p._id || p.id) === id);
        const custData = custRes.data || custRes || [];
        const workData = workRes.data || workRes || [];
        setCustomers(Array.isArray(custData) ? custData.map(c => ({ id: c._id || c.id, ...c })) : []);
        setWorkers(Array.isArray(workData) ? workData.map(u => ({ id: u._id || u.id, ...u })).filter(u => u.role === "Worker") : []);

        if (project) {
          form.setFieldsValue({
            ...project,
            workers: (project.workers || []).map(w => w.id || w._id || w),
            deadline: project.deadline ? dayjs(project.deadline, "DD-MMM-YYYY") : null,
          });
        } else {
          message.error("Project not found");
          navigate("/dashboard/projects/all");
        }
      } catch {
        message.error("Failed to load project");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id, form, navigate]);

  const onFinish = async (values) => {
    try {
      setSaving(true);
      const cost = Number(values.cost || 0);
      const expense = Number(values.expense || 0);
      await api.updateProject(id, {
        ...values,
        profit: cost - expense,
        deadline: values.deadline ? values.deadline.format("DD-MMM-YYYY") : "",
        workers: (values.workers || []).map(wId => {
          const w = workers.find(x => x.id === wId);
          return { id: wId, name: w?.name || "Unknown" };
        }),
      });
      message.success("Project updated successfully");
      navigate("/dashboard/projects/all");
    } catch (error) {
      message.error(error.message || "Failed to update project");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 50 }}><Spin size="large" /></div>;

  return (
    <Row justify="center" style={{ minHeight: '100vh', padding: 16 }}>
      <Col xs={24} md={16} lg={12}>
        <Card title="Edit Project">
          <Form form={form} layout="vertical" onFinish={onFinish}>
            <Form.Item name="projectName" label="Project Name" rules={[{ required: true }]}>
              <Input />
            </Form.Item>
            <Row gutter={16}>
              <Col xs={24} sm={12}>
                <Form.Item name="customerId" label="Customer">
                  <Select options={customers.map(c => ({ value: c.id, label: c.name }))} />
                </Form.Item>
              </Col>
              <Col xs={24} sm={12}>
                <Form.Item name="status" label="Status">
                  <Select options={[{ value: 'Pending', label: 'Pending' }, { value: 'In Progress', label: 'In Progress' }, { value: 'Completed', label: 'Completed' }]} />
                </Form.Item>
              </Col>
            </Row>
            <Form.Item name="workers" label="Workers">
              <Select mode="multiple" options={workers.map(w => ({ value: w.id, label: w.name }))} />
            </Form.Item>
            <Row gutter={16}>
              <Col xs={24} sm={8}><Form.Item name="cost" label="Cost"><Input type="number" /></Form.Item></Col>
              <Col xs={24} sm={8}><Form.Item name="expense" label="Expense"><Input type="number" /></Form.Item></Col>
              <Col xs={24} sm={8}><Form.Item name="deadline" label="Deadline"><DatePicker format="DD-MMM-YYYY" style={{ width: '100%' }} /></Form.Item></Col>
            </Row>
            <Button type="primary" htmlType="submit" loading={saving} block>Save Changes</Button>
          </Form>
        </Card>
      </Col>
    </Row>
  );
};

export default EditProject;
