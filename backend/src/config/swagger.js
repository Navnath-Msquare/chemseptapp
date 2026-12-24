export const swaggerDocument = {
  openapi: '3.0.0',
  info: {
    title: 'ChemSepT Multi-Role Company Management REST API',
    version: '2.0.0',
    description: `
Secure, scalable, production-ready backend supporting four distinct user roles:
1. **OWNER** (Prakash Bandgar) - Complete enterprise, financial, plant & executive authority
2. **MANAGER** - Full operations, dashboard analytics, manufacturing & notice publishing
3. **HR_ADMIN** - Workforce, biometric attendance, leaves, task sheets & shared company documents (Restricted from manufacturing & notice management)
4. **EMPLOYEE** - Private records, biometric punch logs, leave balances, published notices & company document vault.
    `,
    contact: {
      name: 'ChemSepT Engineering Solutions Pvt. Ltd.',
      email: 'contact@chemsept.in',
      url: 'https://www.chemsept.in',
    },
  },
  servers: [
    {
      url: '/api/v1',
      description: 'Active Server (Production / Current Host)',
    },
    {
      url: 'http://localhost:5000/api/v1',
      description: 'Local Development Server',
    },
  ],
  components: {
    securitySchemes: {
      BearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Provide JWT token obtained from /auth/login as: Bearer <token>',
      },
    },
    schemas: {
      LoginRequest: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', example: 'owner@chemsept.in' },
          password: { type: 'string', example: 'Owner@Chemsept2026' },
        },
      },
      LoginResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: { type: 'string', example: 'Login successful' },
          data: {
            type: 'object',
            properties: {
              token: { type: 'string' },
              refreshToken: { type: 'string' },
              user: {
                type: 'object',
                properties: {
                  userId: { type: 'string' },
                  name: { type: 'string', example: 'Prakash Bandgar' },
                  email: { type: 'string', example: 'owner@chemsept.in' },
                  role: { type: 'string', example: 'OWNER' },
                  roleSlug: { type: 'string', example: 'OWNER' },
                  isOwner: { type: 'boolean', example: true },
                  mustChangePassword: { type: 'boolean', example: false },
                  companyId: { type: 'string' },
                  employeeId: { type: 'string', nullable: true },
                  permissions: { type: 'array', items: { type: 'object' } },
                },
              },
            },
          },
        },
      },
      NoticePayload: {
        type: 'object',
        required: ['title', 'description'],
        properties: {
          title: { type: 'string', example: 'Annual Plant Maintenance & Safety Protocol Shutdown' },
          description: { type: 'string', example: 'MIDC Chakan Phase 2 will undergo scheduled thermal & pressure test calibration.' },
          category: { type: 'string', enum: ['General', 'HR', 'Plant Operations', 'Safety & Compliance', 'Emergency', 'Holiday Announcement'] },
          targetAudience: { type: 'string', enum: ['ALL_EMPLOYEES', 'SELECTED_DEPARTMENTS', 'SELECTED_EMPLOYEES'] },
          isPublished: { type: 'boolean', default: true },
          expiryDate: { type: 'string', format: 'date-time' },
        },
      },
      DocumentPayload: {
        type: 'object',
        required: ['title', 'category'],
        properties: {
          title: { type: 'string', example: 'Q4 ISO-9001 Quality & Safety Manual' },
          category: { type: 'string', example: 'Safety & Regulatory' },
          visibility: { type: 'string', enum: ['ALL_EMPLOYEES', 'MANAGEMENT_ONLY', 'HR_ONLY'] },
          publishStatus: { type: 'string', enum: ['Published', 'Draft'] },
        },
      },
    },
  },
  security: [
    {
      BearerAuth: [],
    },
  ],
  paths: {
    '/auth/login': {
      post: {
        summary: 'Authenticate User and return Role, Permissions and JWT',
        tags: ['Authentication'],
        security: [],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/LoginRequest' } } },
        },
        responses: {
          200: { description: 'Authenticated successfully', content: { 'application/json': { schema: { $ref: '#/components/schemas/LoginResponse' } } } },
          401: { description: 'Invalid credentials or inactive account' },
        },
      },
    },
    '/auth/logout': {
      post: {
        summary: 'Logout and revoke refresh token',
        tags: ['Authentication'],
        responses: { 200: { description: 'Logged out successfully' } },
      },
    },
    '/auth/me': {
      get: {
        summary: 'Get Authenticated User Profile and Permissions',
        tags: ['Authentication'],
        responses: { 200: { description: 'User profile fetched' } },
      },
    },
    '/owner/dashboard': {
      get: {
        summary: 'Owner Executive Dashboard (Prakash Bandgar - OWNER role only)',
        tags: ['Role-Based Dashboards'],
        responses: { 200: { description: 'Full enterprise, financial and manufacturing overview' } },
      },
    },
    '/manager/dashboard': {
      get: {
        summary: 'Manager Operations Dashboard (OWNER and MANAGER roles)',
        tags: ['Role-Based Dashboards'],
        responses: { 200: { description: 'Operations, shop floor, batches and notices overview' } },
      },
    },
    '/hr/dashboard': {
      get: {
        summary: 'HR Administrator Dashboard (OWNER, MANAGER and HR_ADMIN roles)',
        tags: ['Role-Based Dashboards'],
        responses: { 200: { description: 'Workforce, biometric punches, leaves, short leaves & task sheet review' } },
      },
    },
    '/employee/dashboard': {
      get: {
        summary: 'Employee Personal Portal Dashboard (All Authenticated Employees)',
        tags: ['Role-Based Dashboards'],
        responses: { 200: { description: 'Own attendance, leaves, task sheets, notices & documents' } },
      },
    },
    '/notices': {
      get: {
        summary: 'Get all company notices (Management View)',
        tags: ['Company Notices'],
        responses: { 200: { description: 'List of company notices' } },
      },
      post: {
        summary: 'Create Company Notice (OWNER & MANAGER only; HR_ADMIN blocked)',
        tags: ['Company Notices'],
        requestBody: {
          required: true,
          content: { 'multipart/form-data': { schema: { $ref: '#/components/schemas/NoticePayload' } } },
        },
        responses: { 201: { description: 'Notice published and notified to staff' } },
      },
    },
    '/notices/published': {
      get: {
        summary: 'Get Active Published Notices for Employee Portal / Mobile App',
        tags: ['Company Notices'],
        responses: { 200: { description: 'List of unexpired published notices' } },
      },
    },
    '/documents': {
      get: {
        summary: 'Get Company Documents (Role-filtered)',
        tags: ['Company Documents'],
        responses: { 200: { description: 'List of accessible company documents' } },
      },
      post: {
        summary: 'Upload & Publish Shared Document (HR_ADMIN, OWNER, MANAGER)',
        tags: ['Company Documents'],
        requestBody: {
          required: true,
          content: { 'multipart/form-data': { schema: { $ref: '#/components/schemas/DocumentPayload' } } },
        },
        responses: { 201: { description: 'Document uploaded and published to employees' } },
      },
    },
    '/documents/{id}/download': {
      get: {
        summary: 'Secure Document Download (Streams file without exposing server path)',
        tags: ['Company Documents'],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'File binary stream download' } },
      },
    },
    '/notifications': {
      get: {
        summary: 'Get User & Company Notifications',
        tags: ['Notifications'],
        responses: { 200: { description: 'Notifications list and unread count' } },
      },
    },
    '/users': {
      get: {
        summary: 'List Organization Users',
        tags: ['User Management'],
        responses: { 200: { description: 'List of system users' } },
      },
      post: {
        summary: 'Create User Account (Protected against unauthorized escalation)',
        tags: ['User Management'],
        responses: { 201: { description: 'User account created' } },
      },
    },
    '/employees': {
      get: {
        summary: 'List Employees (Directory vs Administrative view)',
        tags: ['Employee Management'],
        responses: { 200: { description: 'List of employees' } },
      },
    },
  },
};

