import { z } from 'zod';
import { insertUserSchema, insertTechnicalKnowledgeSchema, users, technicalKnowledge, chatSessions, messages } from './schema';

// ============================================
// SHARED ERROR SCHEMAS
// ============================================
export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
  unauthorized: z.object({
    message: z.string(),
  }),
  forbidden: z.object({
    message: z.string(),
  }),
};

// ============================================
// API CONTRACT
// ============================================
export const api = {
  auth: {
    register: {
      method: 'POST' as const,
      path: '/api/auth/register',
      input: insertUserSchema.extend({
        deviceId: z.string(),
        coupon: z.string().optional()
      }),
      responses: {
        201: z.custom<typeof users.$inferSelect>(),
        400: errorSchemas.validation,
        409: z.object({ message: z.string() }) // Email exists
      },
    },
    login: {
      method: 'POST' as const,
      path: '/api/auth/login',
      input: z.object({
        username: z.string(), // Using email as username
        password: z.string(),
        deviceId: z.string()
      }),
      responses: {
        200: z.custom<typeof users.$inferSelect>(),
        401: errorSchemas.unauthorized,
        403: errorSchemas.forbidden, // Device limit reached
      },
    },
    logout: {
      method: 'POST' as const,
      path: '/api/auth/logout',
      input: z.object({
        deviceId: z.string().optional()
      }),
      responses: {
        200: z.object({ message: z.string() }),
      },
    },
    me: {
      method: 'GET' as const,
      path: '/api/user',
      responses: {
        200: z.custom<typeof users.$inferSelect>(),
        401: errorSchemas.unauthorized,
      },
    },
  },
  knowledge: {
    list: {
      method: 'GET' as const,
      path: '/api/admin/knowledge',
      responses: {
        200: z.array(z.custom<typeof technicalKnowledge.$inferSelect>()),
        403: errorSchemas.forbidden,
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/admin/knowledge',
      input: insertTechnicalKnowledgeSchema,
      responses: {
        201: z.custom<typeof technicalKnowledge.$inferSelect>(),
        403: errorSchemas.forbidden,
      },
    },
    update: {
      method: 'PUT' as const,
      path: '/api/admin/knowledge/:id',
      input: insertTechnicalKnowledgeSchema.partial(),
      responses: {
        200: z.custom<typeof technicalKnowledge.$inferSelect>(),
        403: errorSchemas.forbidden,
        404: errorSchemas.notFound,
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/admin/knowledge/:id',
      responses: {
        204: z.void(),
        403: errorSchemas.forbidden,
        404: errorSchemas.notFound,
      },
    },
  },
  chat: {
    send: {
      method: 'POST' as const,
      path: '/api/chat',
      input: z.object({
        message: z.string(),
        sessionId: z.number().optional(),
        deviceId: z.string(),
      }),
      responses: {
        200: z.object({
          message: z.custom<typeof messages.$inferSelect>(),
          sessionId: z.number(),
        }),
        402: z.object({ message: z.string() }), // Payment required / Limit reached
        403: errorSchemas.forbidden,
      },
    },
    history: {
      method: 'GET' as const,
      path: '/api/chat/history',
      responses: {
        200: z.array(z.custom<typeof chatSessions.$inferSelect>()),
      },
    },
    session: {
      method: 'GET' as const,
      path: '/api/chat/:id',
      responses: {
        200: z.object({
          session: z.custom<typeof chatSessions.$inferSelect>(),
          messages: z.array(z.custom<typeof messages.$inferSelect>()),
        }),
        404: errorSchemas.notFound,
      },
    },
  },
  admin: {
    users: {
      method: 'GET' as const,
      path: '/api/admin/users',
      responses: {
        200: z.array(z.custom<typeof users.$inferSelect>()),
        403: errorSchemas.forbidden,
      },
    },
  }
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
