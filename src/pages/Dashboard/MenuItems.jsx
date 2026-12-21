import {
  HomeOutlined,
  BuildOutlined,
  ContactsOutlined,
  AppstoreOutlined,
  UserAddOutlined,
  UserOutlined,
  TeamOutlined,
  LoginOutlined,
  SettingOutlined,
  ApartmentOutlined,
  AppstoreAddOutlined,
  FundProjectionScreenOutlined,
  DashboardOutlined,
  ShoppingCartOutlined,
  BarChartOutlined,
  MessageOutlined,
  DeleteOutlined,
  OrderedListOutlined,
  FileAddOutlined,
  ToolOutlined,
  AuditOutlined,
  SolutionOutlined,
  ProfileOutlined,
  FileTextOutlined,
} from "@ant-design/icons";

import { Link } from "react-router-dom";

/**
 * PURE MENU (NO FIRESTORE, NO ASYNC)
 */
export const getMenuItems = (role = "Customer") => {
  const allItems = [
    {
      key: "1",
      label: <Link to="/dashboard/home">Home</Link>,
      icon: <HomeOutlined />,
    },
    {
      key: "2",
      label: <Link to="/dashboard/about">About</Link>,
      icon: <FileTextOutlined />,
    },
    {
      key: "3",
      label: <Link to="/dashboard/contact">Contact</Link>,
      icon: <MessageOutlined />,
    },
    {
      key: "4",
      label: <Link to="/dashboard/services">Services</Link>,
      icon: <BuildOutlined />,
    },

    {
      key: "5",
      label: "Projects",
      icon: <FundProjectionScreenOutlined />,
      children: [
        {
          key: "5.1",
          label: <Link to="/dashboard/projects/all">All Projects</Link>,
          icon: <AppstoreOutlined />,
        },
        ...(role === "Admin"
          ? [
              {
                key: "5.2",
                label: <Link to="/dashboard/projects/add">Add Project</Link>,
                icon: <AppstoreAddOutlined />,
              },
            ]
          : []),
      ],
    },

    {
      key: "6",
      label: "Customers",
      icon: <ContactsOutlined />,
      children: [
        {
          key: "6.1",
          label: <Link to="/dashboard/customers/all">All Customers</Link>,
          icon: <TeamOutlined />,
        },
        ...(role === "Admin"
          ? [
              {
                key: "6.2",
                label: <Link to="/dashboard/customers/add">Add Customer</Link>,
                icon: <UserAddOutlined />,
              },
            ]
          : []),
      ],
    },
    {
      key: "7",
      label: "Orders",
      icon: <OrderedListOutlined />,
      children: [
        {
          key: "7.1",
          label: <Link to="/dashboard/orders/all">All Orders</Link>,
          icon: <ProfileOutlined />,
        },
        ...(role === "Admin" || role === "Customer"
          ? [
              {
                key: "7.2",
                label: <Link to="/dashboard/orders/add">Add Order</Link>,
                icon: <FileAddOutlined />,
              },
            ]
          : []),
      ],
    },

    {
      key: "8",
      label: "Users",
      icon: <TeamOutlined />,
      children: [
        {
          key: "8.1",
          label: <Link to="/dashboard/users/all">All Users</Link>,
          icon: <SolutionOutlined />,
        },
        ...(role === "Admin"
          ? [
              {
                key: "8.2",
                label: <Link to="/dashboard/users/add">Add User</Link>,
                icon: <UserAddOutlined />,
              },
              {
                key: "8.3",
                label: (
                  <Link to="/dashboard/users/attendance">Attendance</Link>
                ),
                icon: <AuditOutlined />,
              },
            ]
          : []),
      ],
    },

    {
      key: "9",
      label: "Machines",
      icon: <ToolOutlined />,
      children: [
        {
          key: "9.1",
          label: <Link to="/dashboard/machines">All Machines</Link>,
          icon: <ShoppingCartOutlined />,
        },
        ...(role === "Admin"
          ? [
              {
                key: "9.2",
                label: <Link to="/dashboard/machines/add">Add Machine</Link>,
                icon: <AppstoreAddOutlined />,
              },
            ]
          : []),
      ],
    },

    {
      key: "10",
      label: <Link to="/dashboard/charts">Charts</Link>,
      icon: <BarChartOutlined />,
    },

    {
      key: "13",
      label: <Link to="/dashboard/chat">Chat</Link>,
      icon: <MessageOutlined />,
    },

    ...(role === "Admin"
      ? [
          {
            key: "11",
            label: <Link to="/dashboard/dashboard">Overview</Link>,
            icon: <DashboardOutlined />,
          },
          {
            key: "12",
            label: "Settings",
            icon: <SettingOutlined />,
            children: [
              {
                key: "12.1",
                label: <Link to="/dashboard/settings">General</Link>,
                icon: <ProfileOutlined />,
              },
              {
                key: "12.2",
                label: <Link to="/dashboard/settings/recycle-bin">Recycle Bin</Link>,
                icon: <DeleteOutlined />,
              },
            ],
          },
        ]
      : []),
  ];

  return allItems;
};