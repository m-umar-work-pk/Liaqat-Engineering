import { useEffect, useState } from 'react';
import { Form, Input, InputNumber, Button, Card, message, Row, Col, Typography, Select, Divider, Tag } from 'antd';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import api from '@/config/api';
import { useAuth } from '@/context/Auth';
import { UserOutlined } from '@ant-design/icons';

const { Title, Text } = Typography;

const STATUS_LIST = ['Placed', 'Confirmed', 'Cancelled', 'Paid', 'Delivered'];

const AddOrder = () => {
    const navigate = useNavigate();
    const [form] = Form.useForm();
    const [loading, setLoading] = useState(false);
    const [customers, setCustomers] = useState([]);
    const { userData: currentUser } = useAuth();
    const isAdmin = currentUser?.role === 'Admin';
    const isCustomer = currentUser?.role === 'Customer';

    useEffect(() => {
        const fetchCustomers = async () => {
            try {
                const res = await api.getCustomers();
                const data = res.data || res || [];
                setCustomers(Array.isArray(data) ? data : []);
            } catch {
                message.error('Failed to load customers');
            }
        };
        fetchCustomers();
    }, []);

    useEffect(() => {
        if (isCustomer && currentUser) {
            const fetchCustomerName = async () => {
                try {
                    const res = await api.getCustomers();
                    const data = res.data || res || [];
                    const list = Array.isArray(data) ? data : [];
                    const me = list.find(c => c.uid === currentUser.uid || c.email === currentUser.email);
                    const customerName = me?.name || currentUser.name || '';
                    const customerId = me?._id || me?.id || currentUser.uid || '';
                    form.setFieldsValue({ customerId, clientName: customerName });
                } catch {
                    form.setFieldsValue({
                        customerId: currentUser.uid || '',
                        clientName: currentUser.name || '',
                    });
                }
            };
            fetchCustomerName();
        }
    }, [currentUser, isCustomer, form]);

    const handleCustomerSelect = (id) => {
        const c = customers.find(x => (x._id || x.id) === id);
        if (c) form.setFieldsValue({ clientName: c.name });
    };

    const onFinish = async (values) => {
        setLoading(true);
        try {
            const now = dayjs().format('DD-MMM-YYYY');
            const chat = [];

            if (isAdmin && values.adminPrice) {
                chat.push({
                    sender: 'Admin',
                    senderUid: currentUser?.uid || '',
                    senderName: currentUser?.name || 'Admin',
                    message: `Admin price set: Rs. ${Number(values.adminPrice).toLocaleString()}`,
                    type: 'price',
                    price: values.adminPrice,
                    timestamp: new Date().toISOString(),
                    readBy: [currentUser?.uid || ''],
                });
            }
            if (isCustomer && values.customerOffer) {
                chat.push({
                    sender: 'Customer',
                    senderUid: currentUser?.uid || '',
                    senderName: currentUser?.name || 'Customer',
                    message: `Customer offer: Rs. ${Number(values.customerOffer).toLocaleString()}`,
                    type: 'price',
                    price: values.customerOffer,
                    timestamp: new Date().toISOString(),
                    readBy: [currentUser?.uid || ''],
                });
            }

            const orderData = {
                orderId: `ORD-${Date.now().toString(36).toUpperCase()}`,
                title: values.title,
                description: values.description || '',
                customerId: values.customerId,
                clientName: values.clientName || '',
                customerEmail: currentUser?.email || '',
                adminPrice: isAdmin ? (values.adminPrice || 0) : 0,
                customerOffer: isCustomer ? (values.customerOffer || 0) : 0,
                finalPrice: isAdmin ? (values.adminPrice || 0) : (values.customerOffer || 0),
                orderDate: now,
                startDate: null,
                deadline: isAdmin && values.deadline ? values.deadline.format('DD-MMM-YYYY') : null,
                orderStatus: 'Placed',
                paymentStatus: 'Unpaid',
                notes: values.notes || '',
                createdBy: currentUser?.name || '',
                createdByUid: currentUser?.uid || currentUser?.id || '',
                chat,
                lastMessage: chat.length > 0 ? chat[chat.length - 1].message : '',
                lastMessageAt: new Date().toISOString(),
            };

            await api.createOrder(orderData);
            message.success('Order placed successfully');
            navigate('/dashboard/orders/all');
        } catch {
            message.error('Failed to create order');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{ maxWidth: 900, margin: '0 auto', padding: '16px', minHeight: '100vh' }}>
            <div style={{ marginBottom: 20 }}>
                <Title level={3} style={{ margin: 0, fontSize: 'clamp(18px, 3vw, 24px)' }}>Add New Order</Title>
                <Text type="secondary" style={{ fontSize: 'clamp(12px, 1.5vw, 14px)' }}>
                    {isAdmin ? 'Fill in order details for the customer' : 'Submit your order request'}
                </Text>
            </div>

            <Card styles={{ body: { padding: 'clamp(16px, 3vw, 32px) clamp(12px, 2vw, 24px)' } }} style={{ borderRadius: 10, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
                <Form form={form} layout="vertical" onFinish={onFinish}>
                    <Form.Item name="title" label="Order Name" rules={[{ required: true, message: 'Order name is required' }]}>
                        <Input placeholder="Enter order name" />
                    </Form.Item>

                    {isAdmin ? (
                        <>
                            <Form.Item name="customerId" label="Customer Name" rules={[{ required: true, message: 'Customer is required' }]}>
                                <Select
                                    placeholder="Select customer"
                                    showSearch
                                    optionFilterProp="label"
                                    onChange={handleCustomerSelect}
                                    options={customers.map(c => ({
                                        value: c._id || c.id,
                                        label: c.name,
                                    }))}
                                />
                            </Form.Item>
                            <Form.Item name="clientName" hidden><Input /></Form.Item>
                        </>
                    ) : (
                        <Form.Item label="Customer Name">
                            <Input disabled prefix={<UserOutlined />} value={form.getFieldValue('clientName')} />
                        </Form.Item>
                    )}

                    {isCustomer && <Form.Item name="customerId" hidden><Input /></Form.Item>}
                    {isCustomer && <Form.Item name="clientName" hidden><Input /></Form.Item>}

                    <Form.Item name="description" label="Order Description" rules={[{ required: true, message: 'Description is required' }]}>
                        <Input.TextArea rows={3} placeholder="Describe the order..." />
                    </Form.Item>

                    <Divider style={{ margin: '12px 0' }}>Pricing</Divider>

                    <Row gutter={[12, 0]}>
                        {isCustomer && (
                            <Col xs={24} sm={12}>
                                <Form.Item name="customerOffer" label="Client Offer (PKR)">
                                    <InputNumber style={{ width: '100%' }} min={0} prefix="Rs." placeholder="Your offer" />
                                </Form.Item>
                            </Col>
                        )}
                        {isAdmin && (
                            <Col xs={24} sm={12}>
                                <Form.Item name="adminPrice" label="Admin Price (PKR)">
                                    <InputNumber style={{ width: '100%' }} min={0} prefix="Rs." placeholder="Set admin price" />
                                </Form.Item>
                            </Col>
                        )}
                    </Row>

                    <Divider style={{ margin: '12px 0' }}>Dates</Divider>

                    <Row gutter={[12, 0]}>
                        <Col xs={24} sm={12}>
                            <Form.Item label="Order Placed Date">
                                <Input value={dayjs().format('DD-MMM-YYYY')} disabled />
                            </Form.Item>
                        </Col>
                        {isAdmin && (
                            <Col xs={24} sm={12}>
                                <Form.Item name="deadline" label="Deadline Date">
                                    <Input style={{ width: '100%' }} placeholder="Admin sets deadline" disabled />
                                </Form.Item>
                            </Col>
                        )}
                    </Row>

                    <Divider style={{ margin: '12px 0' }}>Order Status</Divider>

                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
                        {STATUS_LIST.map(s => (
                            <Tag key={s} color={s === 'Placed' ? 'blue' : s === 'Confirmed' ? 'green' : s === 'Cancelled' ? 'red' : s === 'Paid' ? 'cyan' : 'purple'}>
                                {s}
                            </Tag>
                        ))}
                    </div>
                    <div style={{ marginBottom: 16, padding: 10, background: '#f6ffed', borderRadius: 8, border: '1px solid #b7eb8f' }}>
                        <Text type="secondary" style={{ fontSize: 12 }}>
                            Status: <Text strong>Placed</Text> (default) → Customer: Confirm/Cancel → Admin: Paid/Delivered
                        </Text>
                    </div>

                    <Divider style={{ margin: '12px 0' }}>Payment Status</Divider>

                    <div style={{ marginBottom: 16, padding: 10, background: '#fffbe6', borderRadius: 8, border: '1px solid #ffe58f' }}>
                        <Tag color="orange">Unpaid</Tag>
                        <Text type="secondary" style={{ fontSize: 12, marginLeft: 8 }}>
                            Payment status is managed by Admin after order confirmation.
                        </Text>
                    </div>

                    <Form.Item name="notes" label="Additional Notes">
                        <Input.TextArea rows={2} placeholder="Any special instructions..." />
                    </Form.Item>

                    <Row gutter={[12, 0]}>
                        <Col xs={12}>
                            <Button onClick={() => navigate('/dashboard/orders/all')} block>Cancel</Button>
                        </Col>
                        <Col xs={12}>
                            <Button type="primary" htmlType="submit" loading={loading} block>Place Order</Button>
                        </Col>
                    </Row>
                </Form>
            </Card>
        </div>
    );
};

export default AddOrder;
