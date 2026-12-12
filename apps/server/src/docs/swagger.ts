export const swaggerDocument = {
  openapi: '3.0.0',
  info: {
    title: 'IntellMeet API Specification',
    version: '1.0.0',
    description: 'AI-Powered Enterprise Meeting & Collaboration Platform REST API',
  },
  servers: [
    {
      url: '/api/v1',
      description: 'API Version 1',
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
  },
  security: [
    {
      bearerAuth: [],
    },
  ],
  paths: {
    '/auth/register': {
      post: {
        summary: 'Register a new user account',
        tags: ['Authentication'],
        responses: { 201: { description: 'Registered successfully' } },
      },
    },
    '/auth/login': {
      post: {
        summary: 'Authenticate and obtain JWT tokens',
        tags: ['Authentication'],
        responses: { 200: { description: 'Authenticated' } },
      },
    },
    '/meetings': {
      get: {
        summary: 'List user meetings',
        tags: ['Meetings'],
        responses: { 200: { description: 'Meeting list' } },
      },
      post: {
        summary: 'Schedule or start a new meeting',
        tags: ['Meetings'],
        responses: { 201: { description: 'Meeting created' } },
      },
    },
    '/tasks': {
      get: {
        summary: 'List action items and tasks',
        tags: ['Tasks'],
        responses: { 200: { description: 'Tasks list' } },
      },
      post: {
        summary: 'Create a task',
        tags: ['Tasks'],
        responses: { 201: { description: 'Task created' } },
      },
    },
    '/analytics/dashboard': {
      get: {
        summary: 'Retrieve dashboard metrics and statistics',
        tags: ['Analytics'],
        responses: { 200: { description: 'Analytics data' } },
      },
    },
  },
};
