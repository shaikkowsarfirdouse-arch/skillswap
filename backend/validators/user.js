// validators/user.js
import { z } from 'zod';

export const registerSchema = z.object({
  username: z.string().min(3, 'Username must be at least 3 characters'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  bio: z.string().max(1000, 'Bio must be at most 1000 characters').optional(),
  skills: z.array(z.string()).optional(),
  offeredSkills: z.array(z.string()).optional(),
  desiredSkills: z.array(z.string()).optional(),
  skillContext: z.string().max(1000, 'Skill context must be at most 1000 characters').optional(),
  learningGoals: z.array(z.string()).optional(),
  skillLevel: z.string().optional(),
  location: z.string().max(120).optional(),
  city: z.string().max(80).optional(),
  availability: z.array(z.string()).optional(),
  portfolioLinks: z.array(z.string().url()).optional(),
});

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const profileUpdateSchema = z.object({
  username: z.string().min(3, 'Username must be at least 3 characters').optional(),
  bio: z.string().max(1000, 'Bio must be at most 1000 characters').optional(),
  skills: z.array(z.string()).optional(),
  offeredSkills: z.array(z.string()).optional(),
  desiredSkills: z.array(z.string()).optional(),
  skillContext: z.string().max(1000, 'Skill context must be at most 1000 characters').optional(),
  learningGoals: z.array(z.string()).optional(),
  skillLevel: z.string().optional(),
  location: z.string().max(120).optional(),
  city: z.string().max(80).optional(),
  availability: z.array(z.string()).optional(),
  portfolioLinks: z.array(z.string().url()).optional(),
});

