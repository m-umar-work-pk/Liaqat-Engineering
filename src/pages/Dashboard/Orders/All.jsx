import { useState, useEffect, useRef, useCallback } from 'react';
import { Typography, Row, Col, Table, Tag, Space, Button, Input, Select, Popconfirm, message, Modal, Form, InputNumber, DatePicker, Avatar, Grid, Dropdown, Spin, Card, Divider } from 'antd';
import { EditOutlined, DeleteOutlined, PlusOutlined, SearchOutlined, SendOutlined, MessageOutlined, CheckOutlined, CheckCircleOutlined, UserOutlined, PaperClipOutlined, PictureOutlined, VideoCameraOutlined, AudioOutlined, PlayCircleOutlined, PauseCircleOutlined, CloseCircleOutlined, DollarOutlined, FileTextOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import api from '@/config/api';
import { useAuth } from '@/context/Auth';
import ScreenLoader from '@/components/ScreenLoader';
import BillView from './BillView';

const { Title, Text } = Typography;

const STATUS_LIST = ['Placed', 'Confirmed', 'Cancelled', 'Paid', 'Delivered'];
const STATUS_COLORS = { Placed: 'blue', Confirmed: 'green', Cancelled: 'red', Paid: 'cyan', Delivered: 'purple' };
const STATUS_OPTIONS = [{ value: 'All', label: 'All Statuses' }, ...STATUS_LIST.map(s => ({ value: s, label: s }))];

const VoiceWaveform = ({ isPlaying, onClick, duration }) => {
    const bars = 32;
    return (
        <div onClick={onClick} style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', minWidth: 180, padding: '4px 0' }}>
            <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#f0f5ff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, border: '2px solid #1677ff' }}>
                {isPlaying ? <PauseCircleOutlined style={{ fontSize: 16, color: '#1677ff' }} /> : <PlayCircleOutlined style={{ fontSize: 16, color: '#1677ff' }} />}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 1.5, height: 28, flex: 1 }}>
                {Array.from({ length: bars }).map((_, i) => (
                    <div key={i} style={{
                        width: 2.5,
                        height: isPlaying ? undefined : Math.sin(i * 0.5) * 8 + 10,
                        borderRadius: 2,
                        background: '#1677ff',
                        opacity: isPlaying ? 1 : 0.4 + (i / bars) * 0.4,
                        animation: isPlaying ? `waveBar 0.${4 + (i % 5)}s ease-in-out infinite alternate` : 'none',
                        animationDelay: `${i * 0.03}s`,
                    }} />
                ))}
            </div>
            <span style={{ fontSize: 10, color: '#999', flexShrink: 0 }}>{duration || '0:00'}</span>
        </div>
    );
};

const timeAgo = (dateStr) => {
    if (!dateStr) return '';
    const sec = Math.floor((new Date() - new Date(dateStr)) / 1000);
    if (sec < 60) return 'just now';
    const min = Math.floor(sec / 60);
    if (min < 60) return `${min}m ago`;
    const hrs = Math.floor(min / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    if (days < 7) return `${days}d ago`;
    return new Date(dateStr).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
};

const PriceMessage = ({ msg, isMine }) => (
    <div style={{
        background: isMine ? 'linear-gradient(135deg, #1677ff, #0958d9)' : 'linear-gradient(135deg, #f0f5ff, #e6f4ff)',
        border: isMine ? 'none' : '1px solid #d6e4ff',
        padding: '10px 14px',
        borderRadius: isMine ? '12px 12px 4px 12px' : '12px 12px 12px 4px',
        minWidth: 160,
    }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
            <DollarOutlined style={{ fontSize: 12, color: isMine ? '#fff' : '#1677ff' }} />
            <Text style={{ fontSize: 10, color: isMine ? 'rgba(255,255,255,0.8)' : '#999' }}>Price Offer</Text>
        </div>
        <Text strong style={{ fontSize: 18, color: isMine ? '#fff' : '#1677ff' }}>Rs. {Number(msg.price).toLocaleString()}</Text>
    </div>
);

const StatusTimeline = ({ order }) => {
    const items = [
        { label: 'Placed', date: order.orderDate, color: 'blue', done: true },
        { label: 'Confirmed', date: order.confirmDate, color: 'green', done: !!order.confirmDate },
        { label: 'Cancelled', date: order.cancelDate, color: 'red', done: !!order.cancelDate },
        { label: 'Paid', date: order.paidDate, color: 'cyan', done: !!order.paidDate },
        { label: 'Delivered', date: order.deliveredDate, color: 'purple', done: !!order.deliveredDate },
    ];
    return (
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {items.map(i => (
                <Tag key={i.label} color={i.done ? i.color : 'default'} style={{ opacity: i.done ? 1 : 0.5, fontSize: 11 }}>
                    {i.label}{i.date ? `: ${i.date}` : ''}
                </Tag>
            ))}
        </div>
    );
};

const AllOrders = () => {
    const navigate = useNavigate();
    const { userData: currentUser } = useAuth();
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('All');
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [chatInput, setChatInput] = useState('');
    const [uploading, setUploading] = useState(false);
    const [isRecording, setIsRecording] = useState(false);
    const [audioBlob, setAudioBlob] = useState(null);
    const [audioUrl, setAudioUrl] = useState(null);
    const [previewImage, setPreviewImage] = useState(null);
    const chatEndRef = useRef(null);
    const fileInputRef = useRef(null);
    const videoInputRef = useRef(null);
    const mediaRecorderRef = useRef(null);
    const audioChunksRef = useRef([]);
    const [editModalOpen, setEditModalOpen] = useState(false);
    const [editingOrder, setEditingOrder] = useState(null);
    const [billOrder, setBillOrder] = useState(null);
    const [editForm] = Form.useForm();

    const isAdmin = currentUser?.role === 'Admin';
    const isWorker = currentUser?.role === 'Worker';
    const isCustomer = currentUser?.role === 'Customer';
    const screens = Grid.useBreakpoint();

    // Derive the open chat from the latest polled orders instead of syncing state in an effect
    const chatOrder = selectedOrder ? orders.find(o => o.key === selectedOrder.key) || selectedOrder : null;

    const markOrderAsRead = useCallback(async (order) => {
        if (!order || !currentUser?.uid) return;
        const msgs = order.chat || [];
        let changed = false;
        const updated = msgs.map(m => {
            if (m.senderUid !== currentUser.uid) {
                const readers = m.readBy || [];
                if (!readers.includes(currentUser.uid)) {
                    changed = true;
                    return { ...m, readBy: [...readers, currentUser.uid] };
                }
            }
            return m;
        });
        if (changed) {
            try { await api.updateOrder(order.key, { chat: updated }); } catch { /* best-effort read receipt */ }
        }
    }, [currentUser]);

    useEffect(() => {
        if (chatOrder) markOrderAsRead(chatOrder);
    }, [chatOrder, markOrderAsRead]);

    useEffect(() => {
        let intervalId;
        const fetchOrders = async () => {
            try {
                const res = await api.getOrders();
                const list = (res.data || res || []).map(item => ({ key: item._id || item.id, ...item }));
                setOrders(list);
            } catch (err) {
                console.error('Failed to fetch orders:', err);
            } finally {
                setLoading(false);
            }
        };
        fetchOrders();
        intervalId = setInterval(fetchOrders, 10000);
        return () => clearInterval(intervalId);
    }, []);

    useEffect(() => {
        if (chatEndRef.current) chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }, [chatOrder?.chat]);

    const filteredOrders = orders.filter(order => {
        if (isWorker) return true;
        if (!isAdmin && order.createdByUid !== currentUser?.uid) return false;
        if (statusFilter !== 'All' && order.orderStatus !== statusFilter) return false;
        if (search) {
            const q = search.toLowerCase();
            if (!order.orderId?.toLowerCase().includes(q) &&
                !order.title?.toLowerCase().includes(q) &&
                !order.clientName?.toLowerCase().includes(q)) return false;
        }
        return true;
    });

    const sendChatMessage = async (priceMsg = null) => {
        if (!chatOrder) return;
        let msgObj;
        if (priceMsg) {
            msgObj = {
                sender: currentUser?.role || 'customer',
                senderUid: currentUser?.uid || '',
                senderName: currentUser?.name || 'Unknown',
                message: priceMsg.message,
                type: 'price',
                price: priceMsg.price,
                timestamp: new Date().toISOString(),
                readBy: [currentUser?.uid || ''],
            };
        } else {
            if (!chatInput.trim()) return;
            const msgText = chatInput.trim();
            setChatInput('');
            const urlMatch = msgText.match(/^(https?:\/\/[^\s]+)$/);
            msgObj = {
                sender: currentUser?.role || 'customer',
                senderUid: currentUser?.uid || '',
                senderName: currentUser?.name || 'Unknown',
                message: msgText,
                timestamp: new Date().toISOString(),
                readBy: [currentUser?.uid || ''],
            };
            if (urlMatch) { msgObj.type = 'link'; msgObj.url = msgText; }
        }
        try {
            const currentChat = chatOrder.chat || [];
            const finalPrice = msgObj.type === 'price' ? msgObj.price : chatOrder.finalPrice;
            await api.updateOrder(chatOrder.key, {
                chat: [...currentChat, msgObj],
                lastMessage: msgObj.message,
                lastMessageAt: new Date().toISOString(),
                finalPrice,
            });
        } catch {
            message.error("Failed to send message");
        }
    };

    const sendPriceOffer = async () => {
        if (!chatInput.trim() || !chatOrder) return;
        const price = Number(chatInput.replace(/[^\d]/g, ''));
        if (!price || price <= 0) { message.error('Enter a valid price'); return; }
        setChatInput('');
        await sendChatMessage({ message: `${currentUser?.role === 'Admin' ? 'Admin' : 'Customer'} offered: Rs. ${price.toLocaleString()}`, price });
    };

    const uploadFile = async (file, folder) => { const r = await api.uploadFile(file, folder); return r.url; };

    const sendMediaMessage = async (type, url, name) => {
        if (!chatOrder) return;
        const msgObj = { sender: currentUser?.role, senderUid: currentUser?.uid, senderName: currentUser?.name, type, message: name, url, timestamp: new Date().toISOString(), readBy: [currentUser?.uid] };
        try {
            const currentChat = chatOrder.chat || [];
            await api.updateOrder(chatOrder.key, { chat: [...currentChat, msgObj], lastMessage: `[${type}]`, lastMessageAt: new Date().toISOString() });
        } catch { message.error("Failed to send"); }
    };

    const handleFileUpload = async (e, type) => {
        const file = e.target.files?.[0];
        if (!file) return;
        e.target.value = '';
        if (file.size > 50 * 1024 * 1024) { message.error("File too large"); return; }
        setUploading(true);
        try { const url = await uploadFile(file, type === 'image' ? 'chat/images' : 'chat/videos'); await sendMediaMessage(type, url, file.name); }
        catch { message.error("Upload failed"); }
        finally { setUploading(false); }
    };

    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const mr = new MediaRecorder(stream);
            mediaRecorderRef.current = mr;
            audioChunksRef.current = [];
            mr.ondataavailable = (e) => { if (e.data.size > 0) audioChunksRef.current.push(e.data); };
            mr.onstop = () => { const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' }); setAudioBlob(blob); setAudioUrl(URL.createObjectURL(blob)); stream.getTracks().forEach(t => t.stop()); };
            mr.start();
            setIsRecording(true);
        } catch { message.error("Microphone access denied"); }
    };

    const stopRecording = () => { if (mediaRecorderRef.current && isRecording) { mediaRecorderRef.current.stop(); setIsRecording(false); } };

    const sendVoice = async () => {
        if (!audioBlob || !chatOrder) return;
        setUploading(true);
        try { const r = await api.uploadFile(audioBlob, 'chat/voice', 'voice.webm'); await sendMediaMessage('voice', r.url, 'Voice message'); setAudioBlob(null); setAudioUrl(null); }
        catch { message.error("Voice upload failed"); }
        finally { setUploading(false); }
    };

    const renderOrderMessage = (msg) => {
        if (msg.type === 'price') return <PriceMessage msg={msg} isMine={msg.senderUid === currentUser?.uid} />;
        if (msg.type === 'image') return <img src={msg.url} alt="img" onClick={() => setPreviewImage(msg.url)} style={{ maxWidth: 220, maxHeight: 160, borderRadius: 8, cursor: 'pointer', display: 'block' }} />;
        if (msg.type === 'video') return <video src={msg.url} controls style={{ maxWidth: 240, maxHeight: 160, borderRadius: 8, display: 'block' }} />;
        if (msg.type === 'voice') return <VoiceWaveform isPlaying={false} onClick={() => {}} duration={msg.audioDuration || '0:00'} />;
        const urlRegex = /(https?:\/\/[^\s]+)/g;
        const parts = (msg.message || '').split(urlRegex);
        if (parts.length > 1) return <div>{parts.map((p, idx) => p.match(urlRegex) ? <a key={idx} href={p} target="_blank" rel="noopener noreferrer" style={{ color: '#1677ff' }}>{p}</a> : <span key={idx}>{p}</span>)}</div>;
        return msg.message;
    };

    const updateStatus = async (key, newStatus) => {
        const now = dayjs().format('DD-MMM-YYYY');
        const update = { orderStatus: newStatus };
        if (newStatus === 'Confirmed') { update.confirmDate = now; update.startDate = now; }
        else if (newStatus === 'Cancelled') update.cancelDate = now;
        else if (newStatus === 'Paid') update.paidDate = now;
        else if (newStatus === 'Delivered') update.deliveredDate = now;
        try { await api.updateOrder(key, update); message.success(`Order ${newStatus}`); }
        catch { message.error("Failed to update status"); }
    };

    const showEditModal = (order) => {
        setEditingOrder(order);
        setEditModalOpen(true);
        editForm.setFieldsValue({ ...order, deadline: order.deadline ? dayjs(order.deadline, "DD-MMM-YYYY") : null });
    };

    const handleEditSave = () => {
        editForm.validateFields().then(async (values) => {
            try {
                await api.updateOrder(editingOrder.key, {
                    title: values.title, description: values.description, adminPrice: values.adminPrice, finalPrice: values.finalPrice,
                    deadline: values.deadline?.format('DD-MMM-YYYY') || null, notes: values.notes,
                });
                message.success("Order updated.");
                setEditModalOpen(false);
            } catch { message.error("Failed to update order"); }
        });
    };

    const columns = [
        { title: 'ID', dataIndex: 'orderId', key: 'orderId', responsive: ['md'], render: (id) => <Text code style={{ fontSize: 10 }}>{id}</Text> },
        { title: 'Order Name', dataIndex: 'title', key: 'title', ellipsis: true },
        { title: 'Client', dataIndex: 'clientName', key: 'clientName', ellipsis: true, responsive: ['sm'] },
        { title: 'Price', dataIndex: 'finalPrice', key: 'finalPrice', render: (v) => v ? <Text strong style={{ color: '#52c41a', fontSize: 12 }}>Rs. {Number(v).toLocaleString()}</Text> : '-' },
        { title: 'Placed', dataIndex: 'orderDate', key: 'orderDate', responsive: ['lg'] },
        { title: 'Start', dataIndex: 'startDate', key: 'startDate', responsive: ['xl'], render: (v) => v || '-' },
        { title: 'Deadline', dataIndex: 'deadline', key: 'deadline', responsive: ['xl'], render: (v) => v || '-' },
        { title: 'Status', dataIndex: 'orderStatus', key: 'orderStatus', render: (s) => <Tag color={STATUS_COLORS[s]} style={{ fontSize: 11 }}>{s}</Tag> },
        ...(isAdmin ? [{ title: 'Payment', dataIndex: 'paymentStatus', key: 'paymentStatus', responsive: ['xl'], render: (v) => <Tag color={v === 'Paid' ? 'green' : 'orange'}>{v || 'Unpaid'}</Tag> }] : []),
        {
            title: '', key: 'actions', width: 120,
            render: (_, record) => (
                <Space size={4} wrap>
                    <Button type="text" size="small" icon={<MessageOutlined style={{ color: '#faad14' }} />} onClick={() => setSelectedOrder(record)} />
                    <Button type="text" size="small" icon={<FileTextOutlined style={{ color: '#722ed1' }} />} onClick={() => setBillOrder(record)} title="View bill" />

                    {isCustomer && record.orderStatus === 'Placed' && record.createdByUid === currentUser?.uid && (
                        <>
                            <Popconfirm title="Confirm?" onConfirm={() => updateStatus(record.key, 'Confirmed')}>
                                <Button type="text" size="small" icon={<CheckCircleOutlined style={{ color: '#52c41a' }} />} />
                            </Popconfirm>
                            <Popconfirm title="Cancel?" onConfirm={() => updateStatus(record.key, 'Cancelled')}>
                                <Button type="text" size="small" danger icon={<CloseCircleOutlined />} />
                            </Popconfirm>
                        </>
                    )}

                    {isAdmin && record.orderStatus === 'Placed' && (
                        <Popconfirm title="Cancel?" onConfirm={() => updateStatus(record.key, 'Cancelled')}>
                            <Button type="text" size="small" danger icon={<CloseCircleOutlined />} />
                        </Popconfirm>
                    )}

                    {(isAdmin || isWorker) && record.orderStatus === 'Confirmed' && (
                        <Popconfirm title="Mark Paid?" onConfirm={() => updateStatus(record.key, 'Paid')}>
                            <Button type="text" size="small" icon={<CheckOutlined style={{ color: '#52c41a' }} />} />
                        </Popconfirm>
                    )}

                    {(isAdmin || isWorker) && record.orderStatus === 'Paid' && (
                        <Popconfirm title="Mark Delivered?" onConfirm={() => updateStatus(record.key, 'Delivered')}>
                            <Button type="text" size="small" icon={<CheckCircleOutlined style={{ color: '#1677ff' }} />} />
                        </Popconfirm>
                    )}

                    {isAdmin && record.orderStatus !== 'Cancelled' && record.orderStatus !== 'Delivered' && (
                        <Button type="text" size="small" icon={<EditOutlined style={{ color: '#1890ff' }} />} onClick={() => showEditModal(record)} />
                    )}
                </Space>
            )
        },
    ];

    if (loading) return <ScreenLoader />;

    return (
        <div style={{ padding: screens.xs ? 12 : 24, maxWidth: '1400px', margin: '0 auto', minHeight: '100vh' }}>
            <Row justify="space-between" align="middle" gutter={[12, 12]} style={{ marginBottom: 16 }}>
                <Col xs={24} sm={12}><Title level={screens.xs ? 4 : 3} style={{ margin: 0 }}>Orders</Title></Col>
                <Col xs={24} sm={12} style={{ textAlign: screens.xs ? 'left' : 'right' }}>
                    <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/dashboard/orders/add')}>Add Order</Button>
                </Col>
            </Row>

            <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
                <Col xs={24} md={10}><Input placeholder="Search..." prefix={<SearchOutlined />} value={search} onChange={(e) => setSearch(e.target.value)} allowClear /></Col>
                <Col xs={24} md={8}><Select value={statusFilter} onChange={setStatusFilter} options={STATUS_OPTIONS} style={{ width: '100%' }} /></Col>
            </Row>

            {screens.xs ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {filteredOrders.map(order => (
                        <Card key={order.key} size="small" style={{ borderRadius: 8 }}
                            extra={<Button type="text" icon={<MessageOutlined style={{ color: '#faad14' }} />} onClick={() => setSelectedOrder(order)} />}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                                <div>
                                    <Text code style={{ fontSize: 10 }}>{order.orderId}</Text>
                                    <div style={{ fontWeight: 600, marginTop: 2 }}>{order.title}</div>
                                    <Text type="secondary" style={{ fontSize: 12 }}>{order.clientName}</Text>
                                </div>
                                <Tag color={STATUS_COLORS[order.orderStatus]} style={{ fontSize: 10 }}>{order.orderStatus}</Tag>
                            </div>
                            {order.finalPrice && <Text strong style={{ color: '#52c41a', fontSize: 12 }}>Rs. {Number(order.finalPrice).toLocaleString()}</Text>}
                            <div style={{ marginTop: 8 }}><StatusTimeline order={order} /></div>
                            {isAdmin && <div style={{ marginTop: 4 }}><Tag color={order.paymentStatus === 'Paid' ? 'green' : 'orange'} style={{ fontSize: 10 }}>Payment: {order.paymentStatus || 'Unpaid'}</Tag></div>}
                            <Space size={4} wrap style={{ marginTop: 8 }}>
                                <Button size="small" icon={<FileTextOutlined />} onClick={() => setBillOrder(order)}>Bill</Button>
                                {isCustomer && order.orderStatus === 'Placed' && order.createdByUid === currentUser?.uid && (
                                    <>
                                        <Button size="small" type="primary" onClick={() => updateStatus(order.key, 'Confirmed')}>Confirm</Button>
                                        <Button size="small" danger onClick={() => updateStatus(order.key, 'Cancelled')}>Cancel</Button>
                                    </>
                                )}
                                {isAdmin && order.orderStatus === 'Placed' && <Button size="small" danger onClick={() => updateStatus(order.key, 'Cancelled')}>Cancel</Button>}
                                {(isAdmin || isWorker) && order.orderStatus === 'Confirmed' && <Button size="small" type="primary" onClick={() => updateStatus(order.key, 'Paid')}>Paid</Button>}
                                {(isAdmin || isWorker) && order.orderStatus === 'Paid' && <Button size="small" type="primary" onClick={() => updateStatus(order.key, 'Delivered')}>Deliver</Button>}
                                {isAdmin && order.orderStatus !== 'Cancelled' && order.orderStatus !== 'Delivered' && <Button size="small" icon={<EditOutlined />} onClick={() => showEditModal(order)}>Edit</Button>}
                            </Space>
                        </Card>
                    ))}
                </div>
            ) : (
                <Table columns={columns} dataSource={filteredOrders} rowKey="key" scroll={{ x: 'max-content' }} pagination={{ pageSize: 10, showTotal: (t) => `${t} orders` }} expandable={{
                    expandedRowRender: (record) => (
                        <div style={{ padding: 8 }}>
                            <Divider style={{ margin: '0 0 8px' }}>Status Timeline</Divider>
                            <StatusTimeline order={record} />
                            {record.description && <div style={{ marginTop: 8 }}><Text type="secondary">Description:</Text> {record.description}</div>}
                            {record.notes && <div style={{ marginTop: 4 }}><Text type="secondary">Notes:</Text> {record.notes}</div>}
                        </div>
                    ),
                }} />
            )}

            {/* Chat Modal */}
            <Modal
                title={<span><MessageOutlined style={{ marginRight: 8 }} />Chat — {chatOrder?.orderId || ''}</span>}
                open={!!chatOrder} onCancel={() => setSelectedOrder(null)} footer={null}
                width={screens.xs ? '95%' : 520} styles={{ body: { padding: 0 } }}
            >
                <div style={{ background: '#f7f8fa', padding: screens.xs ? 10 : 16, maxHeight: screens.xs ? 300 : 420, overflowY: 'auto' }}>
                    {(!chatOrder?.chat || chatOrder.chat.length === 0) && (
                        <div style={{ textAlign: 'center', color: '#bbb', padding: 40 }}><MessageOutlined style={{ fontSize: 32 }} /><div style={{ marginTop: 8 }}>No messages yet</div></div>
                    )}
                    {chatOrder?.chat?.map((msg, i) => {
                        const isMine = msg.senderUid === currentUser?.uid;
                        const prev = i > 0 ? chatOrder.chat[i - 1] : null;
                        const showAvatar = !prev || prev.senderUid !== msg.senderUid;
                        return (
                            <div key={i} style={{ display: 'flex', justifyContent: isMine ? 'flex-end' : 'flex-start', marginBottom: showAvatar ? 14 : 4 }}>
                                <div style={{ maxWidth: '80%', display: 'flex', flexDirection: isMine ? 'row-reverse' : 'row', alignItems: 'flex-end', gap: showAvatar ? 8 : 0 }}>
                                    {showAvatar ? <Avatar size={24} icon={<UserOutlined />} style={{ background: isMine ? '#1677ff' : '#d9d9d9', flexShrink: 0 }} /> : <div style={{ width: 24, flexShrink: 0 }} />}
                                    <div>
                                        <div style={{
                                            background: msg.type === 'price' ? 'transparent' : (isMine ? '#1677ff' : '#fff'),
                                            color: isMine ? '#fff' : '#222',
                                            padding: msg.type ? '0' : '8px 12px',
                                            borderRadius: isMine ? '12px 12px 4px 12px' : '12px 12px 12px 4px',
                                            boxShadow: msg.type ? 'none' : '0 1px 3px rgba(0,0,0,0.06)',
                                            fontSize: 13, lineHeight: 1.5, wordBreak: 'break-word',
                                        }}>
                                            {renderOrderMessage(msg)}
                                        </div>
                                        <div style={{ display: 'flex', justifyContent: isMine ? 'flex-end' : 'flex-start', alignItems: 'center', gap: 4, marginTop: 2, padding: '0 4px' }}>
                                            <Text style={{ fontSize: 9, color: '#bbb' }}>{timeAgo(msg.timestamp)}</Text>
                                            {isMine && (msg.readBy?.length > 1 ? <CheckCircleOutlined style={{ fontSize: 11, color: '#1677ff' }} /> : <span style={{ fontSize: 11, color: '#bbb' }}><CheckOutlined style={{ opacity: 0.5 }} /><CheckOutlined style={{ marginLeft: -6, opacity: 0.5 }} /></span>)}
                                            <Text style={{ fontSize: 9, color: '#ccc' }}>{msg.senderName}</Text>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                    <div ref={chatEndRef} />
                </div>
                <div style={{ padding: screens.xs ? '8px 10px' : '10px 16px', borderTop: '1px solid #f0f0f0', background: '#fff' }}>
                    {audioUrl && (
                        <div style={{ marginBottom: 8, padding: '6px 10px', background: '#f0f5ff', borderRadius: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
                            <Button type="primary" shape="circle" size="small" icon={<PlayCircleOutlined />} />
                            <span style={{ fontSize: 11, color: '#666' }}>Voice</span>
                            <Button size="small" type="text" danger icon={<DeleteOutlined />} onClick={() => { setAudioBlob(null); setAudioUrl(null); }} />
                            <Button size="small" type="primary" icon={<SendOutlined />} onClick={sendVoice} loading={uploading}>Send</Button>
                        </div>
                    )}
                    <Row gutter={6} align="middle">
                        <Col><Dropdown menu={{ items: [
                            { key: 'image', icon: <PictureOutlined />, label: 'Image', onClick: () => fileInputRef.current?.click() },
                            { key: 'video', icon: <VideoCameraOutlined />, label: 'Video', onClick: () => videoInputRef.current?.click() },
                        ] }} trigger={['click']}><Button type="text" icon={<PaperClipOutlined />} style={{ fontSize: 16 }} /></Dropdown>
                            <input ref={fileInputRef} type="file" accept="image/*" hidden onChange={(e) => handleFileUpload(e, 'image')} />
                            <input ref={videoInputRef} type="file" accept="video/*" hidden onChange={(e) => handleFileUpload(e, 'video')} />
                        </Col>
                        <Col><Button type="text" icon={isRecording ? <PauseCircleOutlined style={{ color: '#ff4d4f' }} /> : <AudioOutlined />} onClick={isRecording ? stopRecording : startRecording} style={{ fontSize: 16, color: isRecording ? '#ff4d4f' : undefined }} /></Col>
                        {isAdmin && <Col><Button type="text" icon={<DollarOutlined style={{ color: '#52c41a' }} />} onClick={sendPriceOffer} style={{ fontSize: 16 }} title="Send price" /></Col>}
                        <Col flex="auto"><Input value={chatInput} onChange={(e) => setChatInput(e.target.value)} onPressEnter={isAdmin ? sendPriceOffer : sendChatMessage} placeholder={isRecording ? "Recording..." : isAdmin ? "Message or price..." : "Type a message..."} disabled={isRecording || uploading} variant="filled" style={{ borderRadius: 20, background: '#f5f5f5', fontSize: screens.xs ? 12 : 14 }} /></Col>
                        <Col>{uploading ? <Spin size="small" /> : <Button type="primary" shape="circle" icon={<SendOutlined />} onClick={sendChatMessage} disabled={!chatInput.trim() || uploading} style={{ width: 34, height: 34 }} />}</Col>
                    </Row>
                </div>
            </Modal>

            <Modal open={!!previewImage} onCancel={() => setPreviewImage(null)} footer={null} width="90%" styles={{ body: { padding: 0, textAlign: 'center', background: '#000' } }}>
                <img src={previewImage} alt="preview" style={{ maxWidth: '100%', maxHeight: '80vh', objectFit: 'contain' }} />
            </Modal>

            {isAdmin && (
                <Modal title="Edit Order" open={editModalOpen} onOk={handleEditSave} onCancel={() => setEditModalOpen(false)} width={screens.xs ? '95%' : 600}>
                    <Form form={editForm} layout="vertical">
                        <Form.Item name="title" label="Order Name"><Input /></Form.Item>
                        <Form.Item name="description" label="Description"><Input.TextArea rows={2} /></Form.Item>
                        <Row gutter={12}>
                            <Col xs={24} sm={8}><Form.Item name="adminPrice" label="Admin Price"><InputNumber style={{ width: '100%' }} prefix="Rs." /></Form.Item></Col>
                            <Col xs={24} sm={8}><Form.Item name="finalPrice" label="Final Price"><InputNumber style={{ width: '100%' }} prefix="Rs." /></Form.Item></Col>
                            <Col xs={24} sm={8}><Form.Item name="deadline" label="Deadline"><DatePicker format="DD-MMM-YYYY" style={{ width: '100%' }} /></Form.Item></Col>
                        </Row>
                        <Form.Item name="notes" label="Additional Notes"><Input.TextArea rows={2} /></Form.Item>
                    </Form>
                </Modal>
            )}

            <BillView order={billOrder} open={!!billOrder} onClose={() => setBillOrder(null)} />

            <style>{`@keyframes waveBar { 0% { height: 4px; opacity: 0.4; } 100% { height: 28px; opacity: 1; } }`}</style>
        </div>
    );
};

export default AllOrders;
