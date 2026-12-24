import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  role: z.enum(['Admin', 'Super Admin', 'Manager', 'Worker', 'Customer']).optional(),
  type: z.enum(['Regular', 'Local', 'Official']).optional(),
  cnic: z.string().optional(),
  phone: z.string().optional(),
  address: z.string().optional(),
  avatarUrl: z.string().url().optional().nullable(),
  salary: z.number().nullable().optional(),
  startDate: z.string().nullable().optional(),
  endDate: z.string().nullable().optional(),
  leaveStart: z.string().nullable().optional(),
  leaveEnd: z.string().nullable().optional(),
});

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const updateUserSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  email: z.string().email().optional(),
  password: z.string().min(6).optional(),
  role: z.enum(['Admin', 'Super Admin', 'Manager', 'Worker', 'Customer']).optional(),
  salary: z.number().optional(),
  specialization: z.string().optional(),
  phone: z.string().optional(),
  cnic: z.string().optional(),
  address: z.string().optional(),
  avatarUrl: z.string().url().optional().nullable(),
  status: z.enum(['Active', 'Inactive', 'On Leave']).optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  leaveStart: z.string().optional(),
  leaveEnd: z.string().optional(),
});

export const customerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  phone: z.string().optional(),
  cnic: z.string().optional(),
  address: z.string().optional(),
  type: z.enum(['Regular', 'Local', 'Official']).optional(),
  avatarUrl: z.string().url().optional().nullable(),
  plainPassword: z.string().optional(),
});

export const orderSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200),
  description: z.string().optional(),
  clientName: z.string().min(1, 'Client name is required'),
  customerId: z.string().optional(),
  adminPrice: z.number().optional(),
  customerOffer: z.number().optional(),
  finalPrice: z.number().optional(),
  orderDate: z.string().optional(),
  startDate: z.string().optional(),
  deadline: z.string().optional(),
});

export const projectSchema = z.object({
  projectName: z.string().min(1, 'Project name is required').max(200),
  clientName: z.string().min(1, 'Client name is required'),
  cost: z.number().optional(),
  expense: z.number().optional(),
  profit: z.number().optional(),
  days: z.number().optional(),
  status: z.enum(['Pending', 'In Progress', 'Completed', 'On Hold']).optional(),
  workers: z.array(z.object({ id: z.string(), name: z.string() })).optional(),
  deadline: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

export const machineSchema = z.object({
  name: z.string().min(1, 'Machine name is required').max(200),
  category: z.string().optional(),
  status: z.enum(['Operational', 'Maintenance', 'Out of Order']).optional(),
  brand: z.string().optional(),
  model: z.string().optional(),
  power: z.string().optional(),
  speed: z.string().optional(),
  weight: z.string().optional(),
  year: z.string().optional(),
  description: z.string().optional(),
});

export const inquirySchema = z.object({
  name: z.string().min(2, 'Name is required').max(100),
  company: z.string().optional(),
  email: z.string().email('Invalid email address'),
  subject: z.string().min(1, 'Subject is required').max(200),
  message: z.string().min(10, 'Message must be at least 10 characters'),
  status: z.enum(['New', 'Read', 'Replied', 'Archived']).optional(),
});

export const locationTrackSchema = z.object({
  ip: z.string().optional(),
  country: z.string().optional(),
  countryCode: z.string().optional(),
  region: z.string().optional(),
  city: z.string().optional(),
  lat: z.number().optional(),
  lon: z.number().optional(),
  timezone: z.string().optional(),
  isp: z.string().optional(),
});

export const conversationSchema = z.object({
  participants: z.array(z.string()).min(1, 'At least one participant required'),
  groupName: z.string().optional(),
  isGroup: z.boolean().optional(),
});

export const messageSchema = z.object({
  text: z.string().min(1, 'Message cannot be empty').max(5000),
  type: z.enum(['text', 'price', 'image']).optional(),
  amount: z.number().optional(),
});

export function validate(schema) {
  return (req, res, next) => {
    try {
      schema.parse(req.body);
      next();
    } catch (err) {
      // Zod v4 exposes `issues`; the v3 `errors` alias was removed.
      if (err instanceof z.ZodError) {
        const issues = err.issues || [];
        return res.status(400).json({
          message: 'Validation failed',
          errors: issues.map(e => ({ field: e.path.join('.'), message: e.message })),
        });
      }
      next(err);
    }
  };
}
