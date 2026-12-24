import { useState, useEffect } from 'react';
import { Layout, Typography, Card, Table, Tag, Button, Radio, Row, Col, message } from 'antd';
import { FileTextOutlined, BarChartOutlined, LeftOutlined, RightOutlined, LoginOutlined, LogoutOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import api from '@/config/api';

const { Content } = Layout;
const { Title, Text } = Typography;

const UserAttendance = () => {
    const [viewMode, setViewMode] = useState('daily');
    const [selectedDate, setSelectedDate] = useState(dayjs().format('DD-MMM-YYYY'));
    const [selectedMonth] = useState(dayjs().format('MMM-YYYY'));
    const [workers, setWorkers] = useState([]);
    const [attendanceRecords, setAttendanceRecords] = useState(() => {
        try {
            const stored = localStorage.getItem('workshop_attendance');
            if (stored) return JSON.parse(stored);
        } catch { /* ignore */ }
        return {};
    });

    useEffect(() => {
        const fetchWorkers = async () => {
            try {
                const res = await api.getUsers();
                const list = (res?.users || res || []).filter(u => u.role === 'Worker').map(u => ({ key: u._id || u.id, ...u }));
                setWorkers(list);
            } catch {
                message.error('Failed to load workers.');
            }
        };
        fetchWorkers();
    }, []);

    const getMinutesWorked = (checkIn, checkOut) => {
        if (!checkIn || !checkOut) return 0;
        const start = dayjs(`01-01-2000 ${checkIn}`, 'DD-MMM-YYYY hh:mm A');
        const end = dayjs(`01-01-2000 ${checkOut}`, 'DD-MMM-YYYY hh:mm A');
        return end.isBefore(start) ? 0 : end.diff(start, 'minute');
    };

    const formatMinutes = (totalMinutes) => {
        if (!totalMinutes || totalMinutes === 0) return '—';
        return `${Math.floor(totalMinutes / 60)}h ${totalMinutes % 60}m`;
    };

    const saveAttendance = (userKey, status, checkIn, checkOut, date = selectedDate) => {
        const updated = { ...attendanceRecords, [date]: { ...(attendanceRecords[date] || {}), [userKey]: { status, checkIn, checkOut } } };
        setAttendanceRecords(updated);
        localStorage.setItem('workshop_attendance', JSON.stringify(updated));
        message.success('Attendance updated.');
    };

    const handleCheckIn = (key) => saveAttendance(key, 'Present', dayjs().format('hh:mm A'), '');
    const handleCheckOut = (key) => {
        const log = attendanceRecords[selectedDate]?.[key] || {};
        saveAttendance(key, 'Present', log.checkIn, dayjs().format('hh:mm A'));
    };

    const changeDate = (offset) => setSelectedDate(dayjs(selectedDate, 'DD-MMM-YYYY').add(offset, 'day').format('DD-MMM-YYYY'));

    const dailyDataSource = workers.map((w) => {
        const log = attendanceRecords[selectedDate]?.[w.key] || { status: 'Absent', checkIn: '', checkOut: '' };
        return { ...w, ...log, hoursWorked: formatMinutes(getMinutesWorked(log.checkIn, log.checkOut)) };
    });

    const monthlyDataSource = workers.map((w) => {
        let p = 0, h = 0, a = 0, m = 0;
        Object.keys(attendanceRecords).forEach((d) => {
            if (d.includes(selectedMonth)) {
                const log = attendanceRecords[d][w.key];
                if (log) {
                    if (log.status === 'Present') p++; else if (log.status === 'Half Day') h++; else a++;
                    m += getMinutesWorked(log.checkIn, log.checkOut);
                } else a++;
            }
        });
        return { ...w, presentDays: p, halfDays: h, absentDays: a, monthlyTotalHours: formatMinutes(m) };
    });

    const dailyColumns = [
        { title: 'Name', dataIndex: 'name', key: 'name', width: 180 },
        { title: 'Role', dataIndex: 'role', key: 'role', width: 140 },
        {
            title: 'Status', dataIndex: 'status', key: 'status', width: 110,
            render: (s) => <Tag color={s === 'Present' ? 'success' : s === 'Half Day' ? 'warning' : 'default'}>{s}</Tag>
        },
        { title: 'Check In', dataIndex: 'checkIn', key: 'checkIn', width: 120 },
        { title: 'Check Out', dataIndex: 'checkOut', key: 'checkOut', width: 120 },
        { title: 'Hours', dataIndex: 'hoursWorked', key: 'hoursWorked', width: 100 },
        {
            title: 'Action', key: 'action', width: 180,
            render: (_, r) => (
                <Row gutter={8} wrap={true}>
                    <Col><Button size="small" icon={<LoginOutlined />} onClick={() => handleCheckIn(r.key)} disabled={r.checkIn !== ''}>Check In</Button></Col>
                    <Col><Button size="small" icon={<LogoutOutlined />} onClick={() => handleCheckOut(r.key)} disabled={!r.checkIn || r.checkOut !== ''}>Check Out</Button></Col>
                </Row>
            )
        }
    ];

    const monthlyColumns = [
        { title: 'Name', dataIndex: 'name', key: 'name', width: 180 },
        { title: 'Role', dataIndex: 'role', key: 'role', width: 140 },
        { title: 'Present', dataIndex: 'presentDays', key: 'presentDays', width: 100 },
        { title: 'Half Days', dataIndex: 'halfDays', key: 'halfDays', width: 100 },
        { title: 'Absent', dataIndex: 'absentDays', key: 'absentDays', width: 100 },
        { title: 'Total Hours', dataIndex: 'monthlyTotalHours', key: 'monthlyTotalHours', width: 120 }
    ];

    return (
        <Layout style={{ padding: 24, background: '#f4f6f9', minHeight: '100vh' }}>
            <Content style={{ maxWidth: 1400, width: '100%', margin: '0 auto', minHeight: '100vh' }}>
                <Row justify="space-between" align="middle" gutter={[16, 16]} style={{ marginBottom: 24 }}>
                    <Col xs={24} sm={12}>
                        <Title level={3} style={{ margin: 0 }}>Worker Attendance</Title>
                        <Text type="secondary">Track check-in, check-out, and monthly summaries.</Text>
                    </Col>
                    <Col xs={24} sm={12} style={{ textAlign: 'right' }}>
                        <Radio.Group value={viewMode} onChange={(e) => setViewMode(e.target.value)} buttonStyle="solid">
                            <Radio.Button value="daily"><FileTextOutlined /> Daily</Radio.Button>
                            <Radio.Button value="monthly"><BarChartOutlined /> Monthly</Radio.Button>
                        </Radio.Group>
                    </Col>
                </Row>

                {viewMode === 'daily' && (
                    <Card variant="borderless" style={{ marginBottom: 16, borderRadius: 12, textAlign: 'center' }}>
                        <Row align="middle" justify="center" gutter={16}>
                            <Col><Button icon={<LeftOutlined />} onClick={() => changeDate(-1)} /></Col>
                            <Col><Text strong style={{ fontSize: 16 }}>{selectedDate}</Text></Col>
                            <Col><Button icon={<RightOutlined />} onClick={() => changeDate(1)} /></Col>
                        </Row>
                    </Card>
                )}

                <Card variant="borderless" styles={{ body: { padding: 0 } }} style={{ borderRadius: 12, overflow: 'hidden' }}>
                    <Table
                        columns={viewMode === 'daily' ? dailyColumns : monthlyColumns}
                        dataSource={viewMode === 'daily' ? dailyDataSource : monthlyDataSource}
                        pagination={false}
                        scroll={{ x: 'max-content' }}
                    />
                </Card>
            </Content>
        </Layout>
    );
};

export default UserAttendance;
