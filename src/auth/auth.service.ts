import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UsersService } from '../users/users.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { buildResponse } from '../common/i18n.helper';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const user = await this.usersService.create({
      fullName: dto.fullName,
      email: dto.email,
      phone: dto.phone,
      password: dto.password,
      preferredLanguage: dto.preferredLanguage || 'en',
    });

    const token = this.signToken(user._id.toString(), user.role);
    return buildResponse(
      true,
      'Account created successfully. Welcome!',
      'Konti yawe yashyizweho neza. Murakaza neza!',
      { user, token },
    );
  }

  async login(dto: LoginDto) {
    const user = await this.usersService.findByPhoneOrEmail(dto.identifier);
    if (!user) {
      throw new UnauthorizedException({
        success: false,
        message: {
          en: 'Invalid credentials. Please check your phone/email and password.',
          rw: "Amakuru yinjira si yo. Reba inomero ya telefoni/imeyili n'ijambo banga.",
        },
      });
    }

    const isMatch = await bcrypt.compare(dto.password, user.password);
    if (!isMatch) {
      throw new UnauthorizedException({
        success: false,
        message: {
          en: 'Invalid credentials. Please check your phone/email and password.',
          rw: "Amakuru yinjira si yo. Reba inomero ya telefoni/imeyili n'ijambo banga.",
        },
      });
    }

    const token = this.signToken(user._id.toString(), user.role);
    const safeUser = user.toJSON();

    return buildResponse(
      true,
      'Login successful. Welcome back!',
      'Injiye neza. Murakaza neza gusubira!',
      { user: safeUser, token },
    );
  }

  private signToken(userId: string, role: string): string {
    return this.jwtService.sign({ sub: userId, role });
  }
}
