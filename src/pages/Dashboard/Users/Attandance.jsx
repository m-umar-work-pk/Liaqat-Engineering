import { useEffect, useState } from 'react';
import { Layout, Typography, Card, Table, Tag, Button, message, Radio } from 'antd';
import { FileTextOutlined, BarChartOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { collection, getDocs } from 'firebase/firestore';
import { firestore } from '@/config/firebase';

const { Content } = Layout;
const { Title, Text } = Typography;

const readAttendance = () => {
    try {
        const stored = localStorage.getItem('workshop_attendance');
        return stored ? JSON.parse(stored) : {};
    } catch {
        return {};
    }
};

const UserAttendance = () => {
    const [viewMode, setViewMode] = useState('daily');
    const [selectedDate] = useState(dayjs().format('DD-MMM-YYYY'));
    const [selectedMonth] = useState(dayjs().format('MMM-YYYY'));
    const [employees, setEmployees] = useState([]);
    const [loadingEmployees, setLoadingEmployees] = useState(true);
    const [attendanceRecords, setAttendanceRecords] = useState(readAttendance);

    // Employees live in Firestore — there is no localStorage user list to read.
    useEffect(() => {
        let cancelled = false;

        const loadEmployees = async () => {
            try {
                const snap = await getDocs(collection(firestore, 'users'));
                if (cancelled) return;

                const list = snap.docs.map((d) => {
                    const data = d.data();
                    return {
                        key: d.id,
                        id: data.cnic || d.id.slice(0, 6).toUpperCase(),
                        name: data.fullName || data.name || 'Unknown',
                        role: data.role || '',
                        status: data.status || '',
                    };
                });

                setEmployees(
                    list.filter((u) => {
                        const role = String(u.role).toLowerCase();
                        const status = String(u.status).toLowerCase();
                        const isStaff = !['client', 'customer'].includes(role);
                        const isActive = !status || status === 'active';
                        return isStaff && isActive;
                    })
                );
            } catch (error) {
                console.error('Failed to load employees:', error);
                message.error('Could not load employees');
            } finally {
                if (!cancelled) setLoadingEmployees(false);
            }
        };

        loadEmployees();
        return () => { cancelled = true; };
    }, []);

    const getMinutesWorked = (checkIn, checkOut) => {
        if (!checkIn || !checkOut) return 0;
        const start = dayjs(`2026-01-01 ${checkIn}`, 'YYYY-MM-DD hh:mm A');
        const end = dayjs(`2026-01-01 ${checkOut}`, 'YYYY-MM-DD hh:mm A');
        return end.isBefore(start) ? 0 : end.diff(start, 'minute');
    };

    const formatMinutesToString = (totalMinutes) => {
        if (!totalMinutes || totalMinutes === 0) return '—';
        return `${Math.floor(totalMinutes / 60)}h ${totalMinutes % 60}m`;
    };

    const saveAttendanceLog = (userKey, status, checkInTime = '', checkOutTime = '', targetDate = selectedDate) => {
        const updatedRecords = { ...attendanceRecords, [targetDate]: { ...(attendanceRecords[targetDate] || {}), [userKey]: { status, checkIn: checkInTime, checkOut: checkOutTime } } };
        setAttendanceRecords(updatedRecords);
        localStorage.setItem('workshop_attendance', JSON.stringify(updatedRecords));
        message.success('Attendance updated successfully.');
    };

    const dailyDataSource = employees.map((emp) => {
        const log = attendanceRecords[selectedDate]?.[emp.key] || { status: 'Absent', checkIn: '', checkOut: '' };
        return { ...emp, ...log, hoursWorked: formatMinutesToString(getMinutesWorked(log.checkIn, log.checkOut)) };
    });

    const monthlyDataSource = employees.map((emp) => {
        let p = 0, h = 0, a = 0, m = 0;
        Object.keys(attendanceRecords).forEach((d) => {
            if (d.includes(selectedMonth)) {
                const log = attendanceRecords[d][emp.key];
                if (log) {
                    if (log.status === 'Present') p++; else if (log.status === 'Half Day') h++; else a++;
                    m += getMinutesWorked(log.checkIn, log.checkOut);
                } else a++;
            }
        });
        return { ...emp, presentDays: p, halfDays: h, absentDays: a, monthlyTotalHours: formatMinutesToString(m) };
    });

    const dailyColumns = [
        { title: 'ID', dataIndex: 'id', width: 90 },
        { title: 'Name', dataIndex: 'name', width: 220 },
        { title: 'Role', dataIndex: 'role', width: 180 },
        { title: 'Status', dataIndex: 'status', width: 130, render: (s) => <Tag color={s === 'Present' ? 'success' : 'error'}>{s}</Tag> },
        { title: 'In', dataIndex: 'checkIn', width: 140 },
        { title: 'Out', dataIndex: 'checkOut', width: 140 },
        { title: 'Hours', dataIndex: 'hoursWorked', width: 150 },
        { title: 'Action', key: 'action', render: (_, record) => <Button type="link" onClick={() => saveAttendanceLog(record.key, 'Present', dayjs().format('hh:mm A'), '')}>Check In</Button> }
    ];

    const monthlyColumns = [
        { title: 'ID', dataIndex: 'id', width: 90 },
        { title: 'Name', dataIndex: 'name', width: 220 },
        { title: 'Role', dataIndex: 'role', width: 180 },
        { title: 'Present', dataIndex: 'presentDays', width: 110, render: (v) => <Tag color="success">{v}</Tag> },
        { title: 'Half Day', dataIndex: 'halfDays', width: 110, render: (v) => <Tag color="warning">{v}</Tag> },
        { title: 'Absent', dataIndex: 'absentDays', width: 110, render: (v) => <Tag color="error">{v}</Tag> },
        { title: 'Total Hours', dataIndex: 'monthlyTotalHours', width: 150 }
    ];

    return (
        <Layout style={{ minHeight: '100vh', background: '#f4f6f9' }}>
            <Content style={{ padding: '32px', maxWidth: '1400px', margin: 'auto', width: '100%' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '32px' }}>
                    <div>
                        <Title level={3}>Attendance Management</Title>
                        <Text type="secondary">Track staff shifts and performance.</Text>
                    </div>
                    <Radio.Group value={viewMode} onChange={(e) => setViewMode(e.target.value)} buttonStyle="solid">
                        <Radio.Button value="daily"><FileTextOutlined /> Daily</Radio.Button>
                        <Radio.Button value="monthly"><BarChartOutlined /> Monthly</Radio.Button>
                    </Radio.Group>
                </div>
                <Card bordered={false} bodyStyle={{ padding: 0 }}>
                    <Table
                        loading={loadingEmployees}
                        columns={viewMode === 'daily' ? dailyColumns : monthlyColumns}
                        dataSource={viewMode === 'daily' ? dailyDataSource : monthlyDataSource}
                        rowKey="key"
                        pagination={false}
                        scroll={{ x: 1000 }}
                    />
                </Card>
            </Content>
        </Layout>
    );
};

export default UserAttendance;
