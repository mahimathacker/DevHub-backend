import { Request } from 'express';
import { 
  Category, 
  Question, 
  Answer, 
  CreateCategoryInput, 
  UpdateCategoryInput, 
  CreateQuestionInput, 
  UpdateQuestionInput, 
  CreateAnswerInput, 
  UpdateAnswerInput,
  VoteType,
  VotesObject
} from '../models/QandA.model';

// Base API Response type
export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
  error?: any; // For validation errors
  pagination?: {
    total: number;
    page: number;
    limit: number;
    pages: number;
  };
}

// Custom user type for authentication
export interface AuthUser {
  id: string;
  email?: string;
}

// Authenticated Request type
export interface AuthenticatedRequest<P = any, B = any> extends Omit<Request<P, any, B>, 'user'> {
  user?: AuthUser;
}

// Export all Q&A types
export type {
  Category,
  Question,
  Answer,
  CreateCategoryInput,
  UpdateCategoryInput,
  CreateQuestionInput,
  UpdateQuestionInput,
  CreateAnswerInput,
  UpdateAnswerInput,
  VoteType,
  VotesObject
}; 