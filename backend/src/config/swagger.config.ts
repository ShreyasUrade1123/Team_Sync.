import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';
import { Express } from 'express';
import { config } from './app.config';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'TeamSync API Documentation',
      version: '1.0.0',
      description: 'Advanced B2B Project Management SaaS API - Complete REST API documentation with authentication, real-time features, and comprehensive endpoints for workspace, project, and task management.',
      contact: {
        name: 'API Support',
        email: 'support@teamsync.com',
      },
      license: {
        name: 'MIT',
        url: 'https://opensource.org/licenses/MIT',
      },
    },
    servers: [
      {
        url: `http://localhost:${config.PORT}${config.BASE_PATH}`,
        description: 'Development server',
      },
      {
        url: `https://api.teamsync.com/api`,
        description: 'Production server',
      },
    ],
    components: {
      securitySchemes: {
        BearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Enter your JWT token in the format: Bearer <token>',
        },
        CookieAuth: {
          type: 'apiKey',
          in: 'cookie',
          name: 'session',
          description: 'Session cookie authentication',
        },
      },
      schemas: {
        User: {
          type: 'object',
          properties: {
            _id: {
              type: 'string',
              description: 'User ID',
              example: '507f1f77bcf86cd799439011',
            },
            name: {
              type: 'string',
              description: 'User full name',
              example: 'John Doe',
            },
            email: {
              type: 'string',
              format: 'email',
              description: 'User email address',
              example: 'john.doe@example.com',
            },
            profilePicture: {
              type: 'string',
              nullable: true,
              description: 'Profile picture URL',
              example: 'https://example.com/avatar.jpg',
            },
            isActive: {
              type: 'boolean',
              description: 'Account active status',
              example: true,
            },
            currentWorkspace: {
              type: 'string',
              nullable: true,
              description: 'Current workspace ID',
              example: '507f1f77bcf86cd799439012',
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
              description: 'Account creation timestamp',
            },
            updatedAt: {
              type: 'string',
              format: 'date-time',
              description: 'Last update timestamp',
            },
          },
        },
        Workspace: {
          type: 'object',
          properties: {
            _id: {
              type: 'string',
              example: '507f1f77bcf86cd799439012',
            },
            name: {
              type: 'string',
              example: 'My Workspace',
            },
            description: {
              type: 'string',
              example: 'Team collaboration workspace',
            },
            owner: {
              type: 'string',
              example: '507f1f77bcf86cd799439011',
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
            },
            updatedAt: {
              type: 'string',
              format: 'date-time',
            },
          },
        },
        Project: {
          type: 'object',
          properties: {
            _id: {
              type: 'string',
              example: '507f1f77bcf86cd799439013',
            },
            name: {
              type: 'string',
              example: 'Website Redesign',
            },
            description: {
              type: 'string',
              example: 'Complete website redesign project',
            },
            emoji: {
              type: 'string',
              example: '🚀',
            },
            workspace: {
              type: 'string',
              example: '507f1f77bcf86cd799439012',
            },
            owner: {
              type: 'string',
              example: '507f1f77bcf86cd799439011',
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
            },
          },
        },
        Task: {
          type: 'object',
          properties: {
            _id: {
              type: 'string',
              example: '507f1f77bcf86cd799439014',
            },
            title: {
              type: 'string',
              example: 'Implement user authentication',
            },
            description: {
              type: 'string',
              example: 'Add JWT-based authentication system',
            },
            status: {
              type: 'string',
              enum: ['TODO', 'IN_PROGRESS', 'DONE', 'CANCELLED'],
              example: 'IN_PROGRESS',
            },
            priority: {
              type: 'string',
              enum: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'],
              example: 'HIGH',
            },
            assignedTo: {
              type: 'string',
              nullable: true,
              example: '507f1f77bcf86cd799439011',
            },
            createdBy: {
              type: 'string',
              example: '507f1f77bcf86cd799439011',
            },
            workspace: {
              type: 'string',
              example: '507f1f77bcf86cd799439012',
            },
            project: {
              type: 'string',
              example: '507f1f77bcf86cd799439013',
            },
            dueDate: {
              type: 'string',
              format: 'date-time',
              nullable: true,
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
            },
            updatedAt: {
              type: 'string',
              format: 'date-time',
            },
          },
        },
        Error: {
          type: 'object',
          properties: {
            message: {
              type: 'string',
              description: 'Error message',
              example: 'Invalid credentials',
            },
            code: {
              type: 'string',
              description: 'Error code',
              example: 'AUTH_FAILED',
            },
          },
        },
      },
      responses: {
        Unauthorized: {
          description: 'Authentication required or invalid token',
          content: {
            'application/json': {
              schema: {
                $ref: '#/components/schemas/Error',
              },
            },
          },
        },
        NotFound: {
          description: 'Resource not found',
          content: {
            'application/json': {
              schema: {
                $ref: '#/components/schemas/Error',
              },
            },
          },
        },
        BadRequest: {
          description: 'Invalid request data',
          content: {
            'application/json': {
              schema: {
                $ref: '#/components/schemas/Error',
              },
            },
          },
        },
        RateLimitExceeded: {
          description: 'Rate limit exceeded',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  message: {
                    type: 'string',
                    example: 'Too many requests, please try again later.',
                  },
                  retryAfter: {
                    type: 'string',
                    example: '60 seconds',
                  },
                },
              },
            },
          },
        },
      },
    },
    tags: [
      {
        name: 'Authentication',
        description: 'User authentication and authorization endpoints',
      },
      {
        name: 'Workspaces',
        description: 'Workspace management endpoints',
      },
      {
        name: 'Projects',
        description: 'Project management endpoints',
      },
      {
        name: 'Tasks',
        description: 'Task management endpoints',
      },
      {
        name: 'Members',
        description: 'Team member management endpoints',
      },
      {
        name: 'Users',
        description: 'User profile management endpoints',
      },
    ],
  },
  apis: ['./src/routes/*.ts', './src/controllers/*.ts'],
};

const swaggerSpec = swaggerJsdoc(options);

export const setupSwagger = (app: Express) => {
  // Swagger UI
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
    explorer: true,
    customCss: '.swagger-ui .topbar { display: none }',
    customSiteTitle: 'TeamSync API Documentation',
  }));

  // JSON endpoint
  app.get('/api-docs.json', (req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.send(swaggerSpec);
  });

  console.log(`📚 Swagger documentation available at http://localhost:${config.PORT}/api-docs`);
};

export default swaggerSpec;
