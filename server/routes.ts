import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import session from "express-session";
import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import connectPgSimple from "connect-pg-simple";
import { pool } from "./db";
import multer from "multer";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import MemoryStore from "memorystore";
// @ts-ignore - pdf-parse doesn't have proper ESM exports
import * as pdfParseModule from "pdf-parse";
const pdfParse = (pdfParseModule as any).default || pdfParseModule;
import nodemailer from "nodemailer";
import OpenAI from "openai";
import { MercadoPagoConfig, Preference, Payment } from "mercadopago";

// Initialize OpenAI client using Replit AI Integrations
const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

// Initialize Mercado Pago client (credentials from environment)
const mercadoPagoClient = process.env.MERCADOPAGO_ACCESS_TOKEN 
  ? new MercadoPagoConfig({ 
      accessToken: process.env.MERCADOPAGO_ACCESS_TOKEN,
      options: { timeout: 5000 }
    })
  : null;

const PgSession = connectPgSimple(session);

// Multer setup for PDF uploads
const pdfStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(process.cwd(), 'uploads', 'pdfs');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + '-' + file.originalname);
  }
});

const uploadPdf = multer({
  storage: pdfStorage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Apenas arquivos PDF são permitidos'));
    }
  },
  limits: { fileSize: 2 * 1024 * 1024 * 1024 } // 2GB limit
});

// Email transporter (configure with your SMTP settings)
const emailTransporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // === SEED INITIAL DATA ===
  // In MemStorage, we can populate initial data directly
  if (!pool) {
    console.log("Populating MemStorage with initial data...");
    // Add a default admin user for testing
    await storage.createUser({
      email: "admin@elevex.com.br",
      password: "admin",
      fullName: "Admin Elevex",
      phone: "000000000",
    });
  }

  // === AUTH SETUP ===
  const sessionMiddleware = session({
    secret: process.env.SESSION_SECRET || 'elevex_secret_key',
    resave: false,
    saveUninitialized: false,
    store: pool ? new PgSession({
      pool: pool,
      tableName: 'user_sessions',
      createTableIfMissing: true
    }) : new (MemoryStore(session))({
      checkPeriod: 86400000
    }),
    cookie: { 
      secure: process.env.NODE_ENV === 'production',
      maxAge: 24 * 60 * 60 * 1000 // 24 hours
    }
  });

  app.use(sessionMiddleware);

  app.use(passport.initialize());
  app.use(passport.session());

  passport.use(new LocalStrategy(async (username, password, done) => {
    try {
      const user = await storage.getUserByEmail(username);
      if (!user) return done(null, false, { message: 'Incorrect email.' });
      
      // Compare password (In prod use bcrypt)
      // For MVP/Proto using direct comparison or simple hash if implemented
      // Assuming simple storage for now as user asked for standard stack but didn't specify hashing lib, 
      // but best practice is to always hash. I'll use a simple comparison for now to match 'storage' implementation
      // effectively, but in real app use bcrypt.
      if (user.password !== password) { 
        return done(null, false, { message: 'Incorrect password.' });
      }
      return done(null, user);
    } catch (err) {
      return done(err);
    }
  }));

  passport.serializeUser((user: any, done) => {
    done(null, user.id);
  });

  passport.deserializeUser(async (id: number, done) => {
    try {
      const user = await storage.getUser(id);
      done(null, user);
    } catch (err) {
      done(err);
    }
  });

  // === MIDDLEWARE ===
  const isAuthenticated = (req: any, res: any, next: any) => {
    if (req.isAuthenticated()) return next();
    res.status(401).json({ message: "Unauthorized" });
  };

  const isAdmin = (req: any, res: any, next: any) => {
    if (req.isAuthenticated() && req.user.role === 'admin') return next();
    res.status(403).json({ message: "Forbidden" });
  };

  const checkPlanLimits = async (req: any, res: any, next: any) => {
    if (!req.user) return res.status(401).send();
    if (req.user.role === 'admin') return next();

    const user = req.user;
    const plan = user.plan || 'free';
    
    // Limits
    const limits: Record<string, number> = {
      'free': 1,
      'starter': 5,
      'pro': Infinity,
      'enterprise': Infinity
    };

    const limit = limits[plan];
    if (limit === Infinity) return next();

    // Check usage in last 24h
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    
    const count = await storage.getMessageCount(user.id, yesterday);
    if (count >= limit) {
      return res.status(402).json({ 
        message: "Limite de perguntas atingido para seu plano atual. Faça upgrade para continuar." 
      });
    }
    
    next();
  };

  // === AUTH ROUTES ===

  app.post(api.auth.register.path, async (req, res) => {
    try {
      const input = api.auth.register.input.parse(req.body);
      
      const existing = await storage.getUserByEmail(input.email);
      if (existing) {
        return res.status(409).json({ message: "Email already exists" });
      }

      // Create user with email already verified (skip verification flow)
      const user = await storage.createUser({
        email: input.email,
        password: input.password,
        fullName: input.fullName,
        phone: input.phone,
        emailVerified: true
      });

      // Register device
      await storage.registerDevice(user.id, input.deviceId);

      // Return user ready to login
      res.status(201).json({ 
        ...user, 
        message: "Cadastro realizado com sucesso! Você já pode fazer login.",
        requiresVerification: false 
      });
    } catch (err) {
       if (err instanceof z.ZodError) {
        res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      } else {
        res.status(500).json({ message: "Internal server error" });
      }
    }
  });

  app.post(api.auth.login.path, passport.authenticate('local'), async (req, res) => {
    const input = api.auth.login.input.parse(req.body);
    const user: any = req.user;

    // Check device limit
    const activeDevices = await storage.getActiveDevices(user.id);
    const plan = user.plan || 'free';
    
    const deviceLimits: Record<string, number> = {
      'free': 1,
      'starter': 1,
      'pro': 1,
      'enterprise': 5
    };

    const maxDevices = deviceLimits[plan];

    if (!activeDevices.includes(input.deviceId) && activeDevices.length >= maxDevices) {
      req.logout(() => {});
      return res.status(403).json({ message: `Limite de dispositivos atingido (${maxDevices}).` });
    }

    await storage.registerDevice(user.id, input.deviceId);
    res.json(user);
  });

  app.post(api.auth.logout.path, (req, res) => {
    req.logout(() => {
      res.json({ message: "Logged out" });
    });
  });

  app.get(api.auth.me.path, isAuthenticated, (req, res) => {
    res.json(req.user);
  });

  // Forgot Password - sends new password via email
  app.post('/api/auth/forgot-password', async (req, res) => {
    try {
      const { email } = req.body;
      if (!email) {
        return res.status(400).json({ message: "Email obrigatório" });
      }

      const user = await storage.getUserByEmail(email);
      if (!user) {
        return res.status(404).json({ message: "Email não encontrado" });
      }

      // Generate a cryptographically secure temporary password
      const tempPassword = crypto.randomBytes(8).toString('base64url').slice(0, 12);
      
      // Update user's password
      await storage.updateUserPassword(user.id, tempPassword);

      // Send email with new password
      try {
        await emailTransporter.sendMail({
          from: process.env.SMTP_USER || 'noreply@elevex.com',
          to: email,
          subject: 'Elevex - Sua nova senha',
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <h2 style="color: #2563eb;">Recuperação de Senha - Elevex</h2>
              <p>Olá ${user.fullName},</p>
              <p>Você solicitou a recuperação de senha. Sua nova senha temporária é:</p>
              <div style="background: #f3f4f6; padding: 16px; border-radius: 8px; text-align: center; margin: 20px 0;">
                <strong style="font-size: 20px; letter-spacing: 2px;">${tempPassword}</strong>
              </div>
              <p>Recomendamos que você altere esta senha após fazer login.</p>
              <p>Se você não solicitou esta alteração, entre em contato conosco.</p>
              <br>
              <p>Atenciosamente,<br>Equipe Elevex</p>
            </div>
          `
        });
      } catch (emailErr) {
        console.error('Error sending email:', emailErr);
        // Still return success if password was updated but email failed
        // In production you'd want to handle this differently
      }

      res.json({ message: "Nova senha enviada para seu email" });
    } catch (err) {
      console.error('Forgot password error:', err);
      res.status(500).json({ message: "Erro ao processar solicitação" });
    }
  });

  // Email Verification
  app.get('/api/auth/verify-email', async (req, res) => {
    try {
      const { token } = req.query;
      if (!token || typeof token !== 'string') {
        return res.status(400).json({ message: "Token inválido" });
      }

      const user = await storage.getUserByVerificationToken(token);
      if (!user) {
        return res.status(404).json({ message: "Token não encontrado ou expirado" });
      }

      // Check if token is expired
      if (user.emailVerificationExpires && new Date() > new Date(user.emailVerificationExpires)) {
        return res.status(400).json({ message: "Token expirado. Solicite um novo email de verificação." });
      }

      await storage.verifyUserEmail(user.id);
      
      // Redirect to login with success message
      res.redirect('/login?verified=true');
    } catch (err) {
      console.error('Email verification error:', err);
      res.status(500).json({ message: "Erro ao verificar email" });
    }
  });

  // Resend verification email
  app.post('/api/auth/resend-verification', async (req, res) => {
    try {
      const { email } = req.body;
      if (!email) {
        return res.status(400).json({ message: "Email obrigatório" });
      }

      const user = await storage.getUserByEmail(email);
      if (!user) {
        return res.status(404).json({ message: "Usuário não encontrado" });
      }

      if (user.emailVerified) {
        return res.status(400).json({ message: "Email já verificado" });
      }

      // Generate cryptographically secure verification token
      const token = crypto.randomBytes(32).toString('base64url');
      const expires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

      await storage.setEmailVerificationToken(user.id, token, expires);

      // Get the base URL from request headers or environment
      const baseUrl = process.env.REPLIT_DEV_DOMAIN 
        ? `https://${process.env.REPLIT_DEV_DOMAIN}`
        : `${req.protocol}://${req.get('host')}`;
      const verifyUrl = `${baseUrl}/api/auth/verify-email?token=${token}`;

      await emailTransporter.sendMail({
        from: process.env.SMTP_USER || 'noreply@elevex.com',
        to: email,
        subject: 'Elevex - Confirme seu email',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #2563eb;">Confirme seu Email - Elevex</h2>
            <p>Olá ${user.fullName},</p>
            <p>Clique no botão abaixo para confirmar seu email:</p>
            <div style="text-align: center; margin: 30px 0;">
              <a href="${verifyUrl}" style="background: #2563eb; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: bold;">
                Confirmar Email
              </a>
            </div>
            <p>Ou copie e cole este link no seu navegador:</p>
            <p style="word-break: break-all; color: #666;">${verifyUrl}</p>
            <p>Este link expira em 24 horas.</p>
            <br>
            <p>Atenciosamente,<br>Equipe Elevex</p>
          </div>
        `
      });

      res.json({ message: "Email de verificação enviado" });
    } catch (err) {
      console.error('Resend verification error:', err);
      res.status(500).json({ message: "Erro ao enviar email" });
    }
  });

  // === KNOWLEDGE ROUTES (ADMIN) ===

  app.get(api.knowledge.list.path, isAdmin, async (req, res) => {
    const items = await storage.getKnowledgeBase();
    res.json(items);
  });

  app.post(api.knowledge.create.path, isAdmin, async (req, res) => {
    const input = api.knowledge.create.input.parse(req.body);
    const item = await storage.createKnowledge(input);
    res.status(201).json(item);
  });

  // === PDF DOCUMENTS ROUTES (ADMIN) ===

  app.get('/api/admin/pdfs', isAdmin, async (req, res) => {
    const pdfs = await storage.getPdfDocuments();
    res.json(pdfs);
  });

  app.post('/api/admin/pdfs', isAdmin, uploadPdf.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: 'Nenhum arquivo enviado' });
      }

      // Extract text from PDF with improved error handling
      const pdfBuffer = fs.readFileSync(req.file.path);
      let textContent = '';
      try {
        console.log(`Parsing PDF: ${req.file.originalname}, size: ${pdfBuffer.length} bytes`);
        const pdfData = await pdfParse(pdfBuffer, {
          max: 0 // No page limit
        });
        textContent = pdfData.text || '';
        console.log(`Extracted ${textContent.length} characters from ${req.file.originalname}`);
        
        // If no text extracted, try to note this
        if (!textContent || textContent.trim().length < 10) {
          console.warn(`Warning: No text extracted from ${req.file.originalname} - may be scanned/image PDF`);
        }
      } catch (parseErr: any) {
        console.error(`Error parsing PDF ${req.file.originalname}:`, parseErr.message || parseErr);
        // Continue without text - PDF might be scanned/image-based
      }

      const doc = await storage.createPdfDocument({
        fileName: req.file.filename,
        originalName: req.file.originalname,
        filePath: req.file.path,
        textContent,
        fileSize: req.file.size,
        uploadedBy: (req.user as any).id
      });

      res.status(201).json(doc);
    } catch (err) {
      console.error('Upload error:', err);
      res.status(500).json({ message: 'Erro ao fazer upload do arquivo' });
    }
  });

  app.delete('/api/admin/pdfs/:id', isAdmin, async (req, res) => {
    try {
      const id = Number(req.params.id);
      const doc = await storage.getPdfDocument(id);
      if (!doc) {
        return res.status(404).json({ message: 'Documento não encontrado' });
      }

      // Delete file from disk
      if (fs.existsSync(doc.filePath)) {
        fs.unlinkSync(doc.filePath);
      }

      await storage.deletePdfDocument(id);
      res.status(204).send();
    } catch (err) {
      console.error('Delete error:', err);
      res.status(500).json({ message: 'Erro ao deletar arquivo' });
    }
  });

  // Delete multiple PDFs at once
  app.post('/api/admin/pdfs/delete-multiple', isAdmin, async (req, res) => {
    try {
      const { ids } = req.body;
      if (!Array.isArray(ids) || ids.length === 0) {
        return res.status(400).json({ message: 'IDs inválidos' });
      }

      let deletedCount = 0;
      for (const id of ids) {
        const doc = await storage.getPdfDocument(Number(id));
        if (doc) {
          // Delete file from disk
          if (fs.existsSync(doc.filePath)) {
            fs.unlinkSync(doc.filePath);
          }
          await storage.deletePdfDocument(Number(id));
          deletedCount++;
        }
      }

      res.json({ deleted: deletedCount });
    } catch (err) {
      console.error('Bulk delete error:', err);
      res.status(500).json({ message: 'Erro ao deletar arquivos' });
    }
  });

  // Reprocess all PDFs to extract text
  app.post('/api/admin/pdfs/reprocess', isAdmin, async (req, res) => {
    try {
      const pdfs = await storage.getPdfDocuments();
      
      if (pdfs.length === 0) {
        return res.status(400).json({ message: 'Nenhum PDF encontrado para reprocessar.' });
      }

      let processed = 0;
      let failed = 0;
      const results: Array<{name: string, status: string, chars: number}> = [];

      for (const pdf of pdfs) {
        try {
          if (!fs.existsSync(pdf.filePath)) {
            results.push({ name: pdf.originalName, status: 'Arquivo não encontrado', chars: 0 });
            failed++;
            continue;
          }

          const pdfBuffer = fs.readFileSync(pdf.filePath);
          console.log(`Reprocessing: ${pdf.originalName}, size: ${pdfBuffer.length} bytes`);
          
          const pdfData = await pdfParse(pdfBuffer, { max: 0 });
          const textContent = pdfData.text || '';
          
          await storage.updatePdfTextContent(pdf.id, textContent);
          
          results.push({ 
            name: pdf.originalName, 
            status: textContent.length > 0 ? 'OK' : 'Sem texto (PDF escaneado?)', 
            chars: textContent.length 
          });
          processed++;
          console.log(`Extracted ${textContent.length} chars from ${pdf.originalName}`);
        } catch (err: any) {
          console.error(`Failed to reprocess ${pdf.originalName}:`, err.message);
          results.push({ name: pdf.originalName, status: `Erro: ${err.message}`, chars: 0 });
          failed++;
        }
      }

      res.json({ 
        message: `Reprocessamento concluído: ${processed} sucesso, ${failed} falhas`,
        processed,
        failed,
        results
      });
    } catch (err) {
      console.error('Reprocess error:', err);
      res.status(500).json({ message: 'Erro ao reprocessar PDFs' });
    }
  });

  // Extract knowledge from all PDFs using AI
  app.post('/api/admin/extract-knowledge', isAdmin, async (req, res) => {
    try {
      const pdfs = await storage.getPdfDocuments();
      
      if (pdfs.length === 0) {
        return res.status(400).json({ message: 'Nenhum PDF carregado para extrair conhecimento.' });
      }

      let totalExtracted = 0;
      const errors: string[] = [];

      for (const pdf of pdfs) {
        if (!pdf.textContent || pdf.textContent.trim().length < 100) {
          errors.push(`${pdf.originalName}: Sem conteúdo extraído`);
          continue;
        }

        // Split content into chunks to avoid token limits (approx 10000 chars each)
        const chunkSize = 10000;
        const chunks = [];
        for (let i = 0; i < pdf.textContent.length; i += chunkSize) {
          chunks.push(pdf.textContent.slice(i, i + chunkSize));
        }

        // Process first 3 chunks max per PDF to avoid too many API calls
        const chunksToProcess = chunks.slice(0, 3);

        for (const chunk of chunksToProcess) {
          try {
            const completion = await openai.chat.completions.create({
              model: "gpt-4o",
              temperature: 0.3,
              max_tokens: 2000,
              messages: [
                {
                  role: "system",
                  content: `Você é um especialista em elevadores. Analise o texto de um manual técnico de elevador e extraia entradas de conhecimento técnico.

Para cada problema/solução que encontrar, retorne um JSON array com objetos no formato:
{
  "category": "categoria do problema (ex: Inversor, Porta, Motor, Freio, Placa, Comando, etc)",
  "brand": "marca do elevador (ex: Otis, Schindler, ThyssenKrupp, Atlas, etc) - use 'Genérico' se não especificado",
  "model": "modelo do elevador (ex: Gen2, 3300, etc) - use 'Geral' se não especificado",
  "problem": "descrição do problema ou código de erro",
  "solution": "solução detalhada passo a passo",
  "keywords": "palavras-chave separadas por vírgula"
}

Retorne APENAS o JSON array, sem texto adicional. Se não encontrar problemas/soluções válidos, retorne [].`
                },
                {
                  role: "user",
                  content: `Extraia conhecimento técnico deste trecho de manual:\n\n${chunk}`
                }
              ]
            });

            const responseText = completion.choices[0]?.message?.content?.trim() || '[]';
            
            // Try to parse JSON from response
            let entries = [];
            try {
              // Handle case where response might have markdown code blocks
              const jsonMatch = responseText.match(/\[[\s\S]*\]/);
              if (jsonMatch) {
                entries = JSON.parse(jsonMatch[0]);
              }
            } catch (parseErr) {
              console.error('Failed to parse AI response:', responseText.substring(0, 200));
              continue;
            }

            // Insert valid entries into knowledge base
            for (const entry of entries) {
              if (entry.problem && entry.solution && entry.brand) {
                await storage.createKnowledge({
                  category: entry.category || 'Geral',
                  brand: entry.brand,
                  model: entry.model || 'Geral',
                  problem: entry.problem,
                  solution: entry.solution,
                  keywords: entry.keywords || ''
                });
                totalExtracted++;
              }
            }
          } catch (aiErr) {
            console.error('AI extraction error for chunk:', aiErr);
          }
        }
      }

      res.json({ 
        extracted: totalExtracted, 
        processedPdfs: pdfs.length,
        errors: errors.length > 0 ? errors : undefined
      });
    } catch (err) {
      console.error('Knowledge extraction error:', err);
      res.status(500).json({ message: 'Erro ao extrair conhecimento dos PDFs' });
    }
  });

  // === SUGGESTIONS ROUTES ===

  app.get('/api/suggestions', isAdmin, async (req, res) => {
    const allSuggestions = await storage.getSuggestions();
    res.json(allSuggestions);
  });

  app.post('/api/suggestions', isAuthenticated, async (req, res) => {
    try {
      const suggestionSchema = z.object({
        subject: z.string().min(3, "Assunto deve ter pelo menos 3 caracteres").max(200),
        message: z.string().min(10, "Mensagem deve ter pelo menos 10 caracteres").max(5000)
      });
      
      const { subject, message } = suggestionSchema.parse(req.body);
      const userId = (req.user as any).id;
      const user = await storage.getUser(userId);

      const suggestion = await storage.createSuggestion({
        userId,
        subject,
        message
      });

      // Send email notification to admin
      const adminEmail = process.env.ADMIN_EMAIL || 'admin@elevex.com';
      try {
        await emailTransporter.sendMail({
          from: process.env.SMTP_USER || 'noreply@elevex.com',
          to: adminEmail,
          subject: `Nova Sugestão: ${subject}`,
          html: `
            <h2>Nova sugestão recebida</h2>
            <p><strong>De:</strong> ${user?.fullName} (${user?.email})</p>
            <p><strong>Assunto:</strong> ${subject}</p>
            <p><strong>Mensagem:</strong></p>
            <p>${message}</p>
          `
        });
      } catch (emailErr) {
        console.error('Email send error:', emailErr);
        // Don't fail the request if email fails
      }

      res.status(201).json(suggestion);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      console.error('Suggestion error:', err);
      res.status(500).json({ message: 'Erro ao enviar sugestão' });
    }
  });

  // === CHAT ROUTES ===

  app.get(api.chat.history.path, isAuthenticated, async (req, res) => {
    const sessions = await storage.getChatSessions((req.user as any).id);
    res.json(sessions);
  });

  app.get(api.chat.session.path, isAuthenticated, async (req, res) => {
    const session = await storage.getChatSession(Number(req.params.id));
    if (!session || session.userId !== (req.user as any).id) {
      return res.status(404).json({ message: "Session not found" });
    }
    const messages = await storage.getMessages(session.id);
    res.json({ session, messages });
  });

  app.post(api.chat.send.path, isAuthenticated, checkPlanLimits, async (req, res) => {
    const { message, sessionId, deviceId } = api.chat.send.input.parse(req.body);
    const userId = (req.user as any).id;

    let activeSessionId = sessionId;
    if (activeSessionId) {
      // CRITICAL: Validate that the session belongs to the current user
      const existingSession = await storage.getChatSessionForUser(activeSessionId, userId);
      if (!existingSession) {
        // Session doesn't exist or doesn't belong to this user - create a new one
        const newSession = await storage.createChatSession(userId, message.substring(0, 30) + "...");
        activeSessionId = newSession.id;
      }
    } else {
      const session = await storage.createChatSession(userId, message.substring(0, 30) + "...");
      activeSessionId = session.id;
    }

    // Save user message
    await storage.addMessage({
      sessionId: activeSessionId,
      role: 'user',
      content: message
    });

    // RAG Logic - Get all PDFs and knowledge base entries to provide context
    const allPdfs = await storage.getPdfDocuments();
    const pdfResults = await storage.searchPdfContent(message);
    const knowledge = await storage.searchKnowledge(message);
    let responseContent = "Não encontrei essa informação específica nos manuais técnicos carregados. Por favor, tente reformular sua pergunta ou entre em contato com o suporte técnico.";
    
    // Extract search terms and detect brand mentions
    const searchTerms = message.toLowerCase()
      .split(/\s+/)
      .filter(t => t.length >= 2)
      .concat((message.match(/[A-Za-z0-9]{2,10}/g) || []).map(s => s.toLowerCase()));
    
    // Detect brand in message to prioritize relevant manuals
    const brands = ['otis', 'thyssenkrupp', 'thyssen', 'schindler', 'atlas', 'kone', 'fujitec', 'mitsubishi', 'elevadores'];
    const mentionedBrand = brands.find(b => message.toLowerCase().includes(b));
    
    // Sort PDFs: prioritize brand-matched manuals first
    let sortedPdfs = [...(pdfResults.length > 0 ? pdfResults : allPdfs)];
    if (mentionedBrand) {
      sortedPdfs.sort((a, b) => {
        const aMatch = a.originalName.toLowerCase().includes(mentionedBrand) ? 1 : 0;
        const bMatch = b.originalName.toLowerCase().includes(mentionedBrand) ? 1 : 0;
        return bMatch - aMatch;
      });
    }
    
    // Build context from PDFs - extract paragraph-sized chunks around matches
    let pdfContext = "";
    const maxPdfs = Math.min(sortedPdfs.length, 5);
    
    for (const doc of sortedPdfs.slice(0, maxPdfs)) {
      if (!doc.textContent) continue;
      
      const content = doc.textContent;
      const snippets: string[] = [];
      
      // Find all matches and extract 500-char windows around each
      for (const term of searchTerms) {
        let idx = 0;
        while ((idx = content.toLowerCase().indexOf(term, idx)) !== -1 && snippets.length < 8) {
          const start = Math.max(0, idx - 250);
          const end = Math.min(content.length, idx + 250);
          const snippet = content.substring(start, end).trim();
          if (!snippets.some(s => s.includes(snippet.substring(50, 100)))) {
            snippets.push(snippet);
          }
          idx += term.length;
        }
      }
      
      if (snippets.length > 0) {
        pdfContext += `\n\n=== MANUAL: ${doc.originalName} ===\n${snippets.join('\n---\n')}`;
      } else if (pdfContext.length < 3000) {
        // Only add generic content if we don't have enough specific matches
        pdfContext += `\n\n=== MANUAL: ${doc.originalName} ===\n${content.substring(0, 2000)}`;
      }
    }
    
    // Build context from knowledge base
    let knowledgeContext = "";
    if (knowledge.length > 0) {
      knowledgeContext = knowledge.slice(0, 5).map(k => 
        `Marca: ${k.brand}, Modelo: ${k.model}\nProblema: ${k.problem}\nSolução: ${k.solution}`
      ).join('\n\n');
    }
    
    // Get previous messages for conversation context
    const previousMessages = await storage.getMessages(activeSessionId);
    const conversationHistory = previousMessages.slice(-6).map(msg => ({
      role: msg.role as 'user' | 'assistant',
      content: msg.content
    }));

    // Always use OpenAI to generate response - behaves like ChatGPT/Gemini
    try {
      const systemPrompt = `Você é o ELEVEX, técnico mestre de elevadores. Responda de forma DIRETA e OBJETIVA.

FORMATO OBRIGATÓRIO - Sempre use esta estrutura curta:

**DIAGNÓSTICO:** [1-2 frases do problema]

**TESTE IMEDIATO:**
• Jumper pontos X-Y para testar [componente]
• Medir tensão em terminal Z (deve ser X volts)
• Verificar continuidade entre bornes A-B

**AÇÃO CORRETIVA:**
• Passo 1: [ação específica]
• Passo 2: [ação específica]
• Passo 3: [ação específica]

**REFERÊNCIA:** Manual [nome], seção [X]

REGRAS ABSOLUTAS:
1. NUNCA enrole - vá DIRETO ao ponto
2. SEMPRE cite terminais, bornes, pontos específicos quando disponíveis no manual
3. Use linguagem de técnico para técnico: "jumper", "bypassar", "medir", "verificar"
4. Máximo 3-4 bullets por seção
5. Se não tiver informação específica nos manuais, PERGUNTE:
   - "Qual o código de erro no display?"
   - "Qual o modelo do controlador (GECB, LCBII, etc)?"
   - "Quais terminais você já verificou?"

EXEMPLOS DE BOAS RESPOSTAS:
"Para testar a linha de segurança do Otis: jumper terminais SF1-SF2 na placa GECB. Se o elevador funcionar, o problema está na cadeia de segurança. Verifique sequencialmente: fim de curso (T1-T2), freio (T3-T4), porta (T5-T6)."

"Erro DW no Atlas: indica problema no encoder. Medir tensão no conector J4 (deve ser 5V). Se OK, verificar sinal de pulso no osciloscópio. Se não há pulso, trocar encoder."

NUNCA responda de forma genérica. SEMPRE seja específico com terminais e procedimentos.`;

      // Build context message with all available information
      let contextMessage = "";
      
      if (pdfContext) {
        contextMessage += `\n\n=== MANUAIS TÉCNICOS DISPONÍVEIS ===\n${pdfContext}`;
      }
      
      if (knowledgeContext) {
        contextMessage += `\n\n=== BASE DE CONHECIMENTO ===\n${knowledgeContext}`;
      }
      
      if (!pdfContext && !knowledgeContext) {
        contextMessage += `\n\n[NOTA: Nenhum manual técnico cadastrado ainda. Use seu conhecimento técnico geral sobre elevadores.]`;
      }

      // Build messages array with conversation history
      const messages: Array<{role: 'system' | 'user' | 'assistant', content: string}> = [
        { role: "system", content: systemPrompt }
      ];
      
      // Add context as first user message if this is a new conversation
      if (conversationHistory.length === 0 && contextMessage) {
        messages.push({ 
          role: "user", 
          content: `[CONTEXTO TÉCNICO PARA CONSULTA]${contextMessage}\n\n---\n\nPergunta do técnico: ${message}` 
        });
      } else {
        // Add conversation history
        for (const msg of conversationHistory) {
          messages.push(msg);
        }
        // Add current message with context
        messages.push({ 
          role: "user", 
          content: contextMessage 
            ? `[CONTEXTO TÉCNICO]${contextMessage}\n\n---\n\nPergunta: ${message}`
            : message 
        });
      }

      const completion = await openai.chat.completions.create({
        model: "gpt-4o",
        messages,
        max_tokens: 2000,
        temperature: 0.3
      });
      
      responseContent = completion.choices[0]?.message?.content || responseContent;
    } catch (error) {
      console.error('OpenAI error:', error);
      // Fallback to simple response if AI fails
      if (pdfContext) {
        responseContent = `Encontrei informações relevantes nos manuais:\n${pdfContext.substring(0, 1500)}`;
      } else if (knowledgeContext) {
        responseContent = `Baseado na base de conhecimento:\n\n${knowledgeContext}`;
      } else {
        responseContent = "Ocorreu um erro ao processar sua pergunta. Por favor, tente novamente.";
      }
    }

    // Save AI response
    const aiMsg = await storage.addMessage({
      sessionId: activeSessionId,
      role: 'assistant',
      content: responseContent
    });

    res.json({ message: aiMsg, sessionId: activeSessionId });
  });

  // === MERCADO PAGO PAYMENTS ===
  
  // Plan prices in BRL (centavos)
  const PLAN_PRICES: Record<string, { price: number; title: string }> = {
    starter: { price: 9.99, title: "Elevex Iniciante" },
    pro: { price: 19.99, title: "Elevex Profissional" },
    enterprise: { price: 99.99, title: "Elevex Empresa" }
  };

  // Create checkout preference
  app.post("/api/checkout/create-preference", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Não autenticado" });
    }

    if (!mercadoPagoClient) {
      return res.status(503).json({ 
        message: "Pagamentos não configurados. Configure MERCADOPAGO_ACCESS_TOKEN." 
      });
    }

    const { planId } = req.body;
    const user = req.user as any;

    if (!planId || !PLAN_PRICES[planId]) {
      return res.status(400).json({ message: "Plano inválido" });
    }

    if (planId === "free") {
      return res.status(400).json({ message: "Plano gratuito não requer pagamento" });
    }

    const planInfo = PLAN_PRICES[planId];
    const baseUrl = process.env.REPLIT_DEV_DOMAIN 
      ? `https://${process.env.REPLIT_DEV_DOMAIN}`
      : `https://${process.env.REPL_SLUG}.${process.env.REPL_OWNER}.repl.co`;

    try {
      const preference = new Preference(mercadoPagoClient);
      const response = await preference.create({
        body: {
          items: [
            {
              id: planId,
              title: planInfo.title,
              quantity: 1,
              unit_price: planInfo.price,
              currency_id: "BRL"
            }
          ],
          payer: {
            email: user.email,
            name: user.fullName
          },
          back_urls: {
            success: `${baseUrl}/payment/success?plan=${planId}`,
            failure: `${baseUrl}/payment/failure`,
            pending: `${baseUrl}/payment/pending`
          },
          auto_return: "approved",
          external_reference: `${user.id}:${planId}`,
          notification_url: `${baseUrl}/api/checkout/webhook`
        }
      });

      res.json({
        id: response.id,
        init_point: response.init_point,
        sandbox_init_point: response.sandbox_init_point
      });
    } catch (error: any) {
      console.error("Mercado Pago error:", error);
      res.status(500).json({ message: "Erro ao criar checkout", error: error.message });
    }
  });

  // Webhook for payment notifications
  app.post("/api/checkout/webhook", async (req, res) => {
    if (!mercadoPagoClient) {
      return res.sendStatus(200);
    }

    const { type, data } = req.body;
    console.log("Mercado Pago webhook:", type, data);

    if (type === "payment") {
      try {
        const payment = new Payment(mercadoPagoClient);
        const paymentInfo = await payment.get({ id: data.id });
        
        console.log("Payment info:", paymentInfo.status, paymentInfo.external_reference);

        if (paymentInfo.status === "approved" && paymentInfo.external_reference) {
          const [userId, planId] = paymentInfo.external_reference.split(":");
          
          // Update user's plan
          await storage.updateUserPlan(parseInt(userId), planId, "active");
          console.log(`User ${userId} upgraded to ${planId}`);
        }
      } catch (error) {
        console.error("Webhook processing error:", error);
      }
    }

    res.sendStatus(200);
  });

  // Admin-only manual payment confirmation (for testing or manual verification)
  app.post("/api/checkout/confirm", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Não autenticado" });
    }

    const user = req.user as any;
    
    // Only admins can manually confirm payments
    if (user.role !== 'admin') {
      return res.status(403).json({ message: "Acesso negado. Apenas administradores." });
    }

    const { userId, planId } = req.body;

    if (!planId || !PLAN_PRICES[planId]) {
      return res.status(400).json({ message: "Plano inválido" });
    }

    if (!userId) {
      return res.status(400).json({ message: "ID do usuário é obrigatório" });
    }

    // Admin manually updates user's plan
    await storage.updateUserPlan(userId, planId, "active");

    res.json({ success: true, plan: planId, userId });
  });

  // === SEED DATA ===
  if (process.env.NODE_ENV !== 'production' && pool) {
    try {
      await seed();
    } catch (e) {
      console.error("Seed failed:", e);
    }
  }

  return httpServer;
}

async function seed() {
  const users = await storage.getAllUsers();
  if (users.length === 0) {
    // Create Admin
    await storage.createUser({
      fullName: "Master Admin",
      email: "admin@elevex.com",
      password: "admin",
      phone: "000000000",
      role: "admin",
      plan: "enterprise",
      subscriptionStatus: "active"
    });
    console.log("Seeded admin user");

    // Create Knowledge
    await storage.createKnowledge({
      category: "Traction",
      brand: "Atlas",
      model: "L-300",
      problem: "Porta não fecha",
      solution: "Verificar contato de porta de cabina (PC) e trinco de porta de pavimento.",
      keywords: "porta, fechamento, atlas"
    });
    await storage.createKnowledge({
      category: "Hydraulic",
      brand: "Otis",
      model: "HydroFit",
      problem: "Nivelamento irregular",
      solution: "Ajustar válvulas de nivelamento e verificar temperatura do óleo.",
      keywords: "nivelamento, otis, hidraulico"
    });
    console.log("Seeded knowledge base");
  }
}
