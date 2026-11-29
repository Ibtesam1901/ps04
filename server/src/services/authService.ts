import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { userRepository } from '../repositories/userRepository';
import { profileRepository } from '../repositories/profileRepository';
import { config } from '../config';
import { AuthenticatedUser } from '../types';

export class AuthService {
  public async register(email: string, password: string, fullName: string): Promise<{ token: string; user: AuthenticatedUser }> {
    const existing = await userRepository.findByEmail(email);
    if (existing) {
      const error: any = new Error('An account with this email address already exists');
      error.status = 400;
      error.code = 'EMAIL_ALREADY_EXISTS';
      throw error;
    }

    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(password, salt);
    const userId = uuidv4();

    const userAccount = await userRepository.create({
      id: userId,
      email,
      password_hash,
      created_at: new Date().toISOString(),
    });

    // Initialize corresponding profile
    await profileRepository.upsert({
      id: userId,
      full_name: fullName,
      email,
      phone: '',
      date_of_birth: '',
      address_line: '',
      city: '',
      state: '',
      postal_code: '',
      institution: '',
      degree: '',
      branch: '',
      semester: '',
    });

    const user: AuthenticatedUser = {
      id: userAccount.id,
      email: userAccount.email,
    };

    const token = jwt.sign(user, config.jwtSecret, { expiresIn: '7d' });

    return { token, user };
  }

  public async login(email: string, password: string): Promise<{ token: string; user: AuthenticatedUser }> {
    const userAccount = await userRepository.findByEmail(email);
    if (!userAccount) {
      const error: any = new Error('Invalid email or password');
      error.status = 401;
      error.code = 'INVALID_CREDENTIALS';
      throw error;
    }

    const match = await bcrypt.compare(password, userAccount.password_hash);
    if (!match) {
      const error: any = new Error('Invalid email or password');
      error.status = 401;
      error.code = 'INVALID_CREDENTIALS';
      throw error;
    }

    const user: AuthenticatedUser = {
      id: userAccount.id,
      email: userAccount.email,
    };

    const token = jwt.sign(user, config.jwtSecret, { expiresIn: '7d' });

    return { token, user };
  }

  public async me(userId: string): Promise<AuthenticatedUser> {
    const userAccount = await userRepository.findById(userId);
    if (!userAccount) {
      const error: any = new Error('User not found');
      error.status = 404;
      error.code = 'USER_NOT_FOUND';
      throw error;
    }
    return {
      id: userAccount.id,
      email: userAccount.email,
    };
  }
}

export const authService = new AuthService();
