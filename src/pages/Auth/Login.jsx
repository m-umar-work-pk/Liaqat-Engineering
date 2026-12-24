import { useState } from "react";
import { Button, Form, Input, Typography, App } from "antd";
import { useAuth } from "@/context/Auth";
import { Link, useNavigate } from "react-router-dom";

const { Title, Text } = Typography;
const { Item } = Form;

const Login = () => {
  const { message } = App.useApp();
  const { handleLogin } = useAuth();
  const navigate = useNavigate();
  const [isProcessing, setIsProcessing] = useState(false);

  const handleSubmit = async (values) => {
    const { email, password } = values;

    if (!email || !password) {
      return message.error("Please complete all input fields");
    }

    setIsProcessing(true);

    try {
      await handleLogin(email, password);
      navigate("/dashboard/home", { replace: true });
      message.success("Login successful!");
    } catch (error) {
      console.error("Login Error:", error);
      message.error(error.message || "Login failed");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <main className="auth p-4">
      <div
        className="card p-4 mx-auto"
        style={{ maxWidth: "400px", width: "100%" }}
      >
        <Title level={2} className="text-center">
          Login
        </Title>

        <Form
          layout="vertical"
          onFinish={handleSubmit}
        >
          <Item
            label="Email"
            name="email"
            rules={[
              {
                required: true,
                message: "Please enter your email",
              },
              {
                type: "email",
                message: "Enter a valid email",
              },
            ]}
          >
            <Input
              size="large"
              placeholder="Enter your email"
              autoComplete="email"
            />
          </Item>

          <Item
            label="Password"
            name="password"
            rules={[
              {
                required: true,
                message: "Please enter your password",
              },
            ]}
          >
            <Input.Password
              size="large"
              placeholder="Enter your password"
              autoComplete="current-password"
            />
          </Item>

          <Button
            type="primary"
            htmlType="submit"
            block
            loading={isProcessing}
          >
            Login
          </Button>

          <div className="text-center mt-4">
            <Text type="secondary">
              Don't have an account?{" "}
            </Text>

            <Link to="/auth/register">
              Register Here
            </Link>
          </div>
        </Form>
      </div>
    </main>
  );
};

export default Login;
